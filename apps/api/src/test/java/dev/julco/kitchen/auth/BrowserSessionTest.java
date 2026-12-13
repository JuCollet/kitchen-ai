package dev.julco.kitchen.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import dev.julco.kitchen.HouseholdFixture;
import dev.julco.kitchen.TestcontainersConfiguration;
import dev.julco.kitchen.user.AppUser;
import jakarta.persistence.EntityManager;
import jakarta.servlet.http.Cookie;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUserAuthority;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.savedrequest.SavedRequest;
import org.springframework.security.web.webauthn.api.PublicKeyCredentialRequestOptions;
import org.springframework.session.Session;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Browser sessions are stored in PostgreSQL: they survive a restart or a redeploy of the API.
 *
 * <p>"The previous pod" is a second session repository built here on the same database, as the
 * API instance running before a redeploy: the application under test has never seen its sessions
 * in memory, and can only find them in the database. Session writes run in their own transaction
 * (Spring Session's default), so they are committed even though the test itself rolls back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class BrowserSessionTest {

    private static final int THIRTY_DAYS_IN_SECONDS = 30 * 24 * 3600;

    @Autowired MockMvc mvc;
    @Autowired EntityManager em;
    @Autowired JdbcTemplate jdbc;
    @Autowired PlatformTransactionManager transactionManager;
    @Autowired JdbcIndexedSessionRepository sessions;

    private TransactionTemplate ownTransaction;
    private JdbcIndexedSessionRepository previousPod;

    @BeforeEach
    void previousPod() {
        ownTransaction = new TransactionTemplate(transactionManager);
        ownTransaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        previousPod = new JdbcIndexedSessionRepository(jdbc, ownTransaction);
        previousPod.setConversionService(BrowserSessions.conversionService(getClass().getClassLoader()));
        previousPod.setDefaultMaxInactiveInterval(Duration.ofDays(30));
    }

    @Test
    void a_google_sign_in_from_before_the_redeploy_is_still_signed_in() throws Exception {
        AppUser user = HouseholdFixture.createUser(em, "Nina");
        String sessionId = storedByThePreviousPod(googleSignIn(user));

        mvc.perform(get("/api/me").with(SessionCookie.of(sessionId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value(user.getEmail()));
        // Indexed by the Kitchen user id, never by the email or the name.
        assertThat(jdbc.queryForObject(
                        "select principal_name from spring_session where session_id = ?", String.class, sessionId))
                .isEqualTo(user.getId().toString());
    }

    @Test
    void an_unknown_session_cookie_is_not_signed_in() throws Exception {
        mvc.perform(get("/api/me").with(SessionCookie.of("00000000-0000-0000-0000-000000000000")))
                .andExpect(status().isUnauthorized());
    }

    /**
     * A KITCHEN_SESSION cookie left by the in-memory sessions of before: Tomcat's 32 hexadecimal
     * characters are valid base64, and "AAAA" decodes to three zero bytes, which PostgreSQL refuses
     * in a query parameter. Such a cookie is ignored: no 500, and sign-in starts a new session.
     */
    @Test
    void a_cookie_from_the_in_memory_sessions_is_ignored_instead_of_failing() throws Exception {
        Cookie legacy = new Cookie(SessionCookie.NAME, "AAAA0123456789ABCDEF0123456789AB");

        mvc.perform(get("/api/me").cookie(legacy)).andExpect(status().isUnauthorized());

        SessionCookie browser = new SessionCookie();
        browser.keep(mvc.perform(get("/oauth2/authorization/google").cookie(legacy)))
                .andExpect(status().is3xxRedirection());
        assertThat(BrowserSessions.isSessionId(browser.sessionId())).isTrue();
        assertThat(count(browser.sessionId())).isEqualTo(1);
    }

    @Test
    void the_session_cookie_keeps_its_name_attributes_and_thirty_day_timeout() throws Exception {
        SessionCookie browser = new SessionCookie();
        browser.keep(mvc.perform(get("/oauth2/authorization/google").with(browser)))
                .andExpect(status().is3xxRedirection())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, org.hamcrest.Matchers.allOf(
                        org.hamcrest.Matchers.startsWith("KITCHEN_SESSION="),
                        org.hamcrest.Matchers.containsString("Path=/"),
                        org.hamcrest.Matchers.containsString("Secure"),
                        org.hamcrest.Matchers.containsString("HttpOnly"),
                        org.hamcrest.Matchers.containsString("SameSite=Lax"))));

        assertThat(jdbc.queryForObject("select max_inactive_interval from spring_session where session_id = ?",
                        Integer.class, browser.sessionId()))
                .isEqualTo(THIRTY_DAYS_IN_SECONDS);
    }

    /**
     * Everything Spring Security keeps in the session between two requests is read back after a
     * restart: a Google sign-in in progress, a passkey challenge, and an AI's authorization request
     * waiting for the person to sign in.
     */
    @Test
    void sign_ins_in_progress_and_saved_ai_authorization_requests_survive_a_restart() throws Exception {
        SessionCookie google = new SessionCookie();
        google.keep(mvc.perform(get("/oauth2/authorization/google").with(google))).andExpect(status().is3xxRedirection());
        assertThat(readByANewPod(google.sessionId())).hasAtLeastOneElementOfType(OAuth2AuthorizationRequest.class);

        SessionCookie passkey = new SessionCookie();
        passkey.keep(mvc.perform(post("/webauthn/authenticate/options").with(passkey).with(csrf())))
                .andExpect(status().isOk());
        assertThat(readByANewPod(passkey.sessionId())).hasAtLeastOneElementOfType(PublicKeyCredentialRequestOptions.class);

        SessionCookie ai = new SessionCookie();
        // The authorization server reads the parameters from the query string.
        String authorize = UriComponentsBuilder.fromPath("/oauth2/authorize")
                .queryParam("response_type", "code")
                .queryParam("client_id", registeredAiClient())
                .queryParam("redirect_uri", "https://claude.ai/api/mcp/auth_callback")
                .queryParam("scope", "kitchen")
                .queryParam("state", "client-state")
                .queryParam("resource", "http://localhost:5173/mcp")
                .queryParam("code_challenge", "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM")
                .queryParam("code_challenge_method", "S256")
                .encode()
                .toUriString();
        ai.keep(mvc.perform(get(authorize).with(ai).accept(MediaType.TEXT_HTML)))
                .andExpect(status().is3xxRedirection())
                .andExpect(header().string(HttpHeaders.LOCATION, org.hamcrest.Matchers.endsWith("/sign-in")));
        List<Object> saved = readByANewPod(ai.sessionId());
        assertThat(saved).hasAtLeastOneElementOfType(SavedRequest.class);
        assertThat(saved.stream().filter(SavedRequest.class::isInstance).map(SavedRequest.class::cast).findFirst()
                        .orElseThrow().getRedirectUrl())
                .contains("/oauth2/authorize").contains("client-state");
    }

    /** After an upgrade a stored class may no longer be readable: the person is signed out, no error. */
    @Test
    void an_unreadable_session_signs_the_person_out_instead_of_failing() throws Exception {
        AppUser user = HouseholdFixture.createUser(em, "Nina");
        String sessionId = storedByThePreviousPod(googleSignIn(user));
        ownTransaction.executeWithoutResult(status -> jdbc.update("""
                update spring_session_attributes set attribute_bytes = ?
                where session_primary_id = (select primary_id from spring_session where session_id = ?)""",
                new byte[] {(byte) 0xAC, (byte) 0xED, 0, 5, 1, 2, 3}, sessionId));

        mvc.perform(get("/api/me").with(SessionCookie.of(sessionId))).andExpect(status().isUnauthorized());
    }

    @Test
    void expired_sessions_are_deleted_and_live_ones_kept() {
        var expiredRow = previousPod.createSession();
        Session expired = expiredRow;
        expired.setLastAccessedTime(Instant.now().minus(Duration.ofDays(31)));
        previousPod.save(expiredRow);
        var liveRow = previousPod.createSession();
        Session live = liveRow;
        previousPod.save(liveRow);

        sessions.cleanUpExpiredSessions();

        assertThat(count(expired.getId())).isZero();
        assertThat(count(live.getId())).isOne();
    }

    private static SecurityContext googleSignIn(AppUser user) {
        Instant now = Instant.now();
        OidcIdToken idToken = OidcIdToken.withTokenValue("id-token")
                .subject("google-subject")
                .claim("email", user.getEmail())
                .claim("email_verified", true)
                .issuedAt(now)
                .expiresAt(now.plusSeconds(3600))
                .build();
        OidcUser google = new DefaultOidcUser(Set.of(new OidcUserAuthority(idToken)), idToken);
        OidcUser kitchen = GoogleOidcUserService.kitchenUser(google, user.getId());
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(new OAuth2AuthenticationToken(kitchen, kitchen.getAuthorities(), "google"));
        return context;
    }

    private String storedByThePreviousPod(SecurityContext context) {
        var row = previousPod.createSession();
        Session session = row;
        session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);
        previousPod.save(row);
        return session.getId();
    }

    /** The session's attributes, deserialized by a repository that has never seen them. */
    private List<Object> readByANewPod(String sessionId) {
        JdbcIndexedSessionRepository newPod = new JdbcIndexedSessionRepository(jdbc, ownTransaction);
        newPod.setConversionService(BrowserSessions.conversionService(getClass().getClassLoader()));
        Session session = newPod.findById(sessionId);
        assertThat(session).isNotNull();
        List<Object> attributes = new ArrayList<>();
        for (String name : session.getAttributeNames()) {
            Object value = session.getAttribute(name);
            assertThat(value).as("attribute %s read back", name).isNotNull();
            attributes.add(value);
        }
        return attributes;
    }

    private String registeredAiClient() throws Exception {
        String registration = mvc.perform(post("/oauth2/register").contentType(MediaType.APPLICATION_JSON).content("""
                        {"client_name": "Claude", "token_endpoint_auth_method": "none",
                         "redirect_uris": ["https://claude.ai/api/mcp/auth_callback"]}"""))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(registration, "$.client_id");
    }

    private int count(String sessionId) {
        return jdbc.queryForObject("select count(*) from spring_session where session_id = ?", Integer.class, sessionId);
    }
}
