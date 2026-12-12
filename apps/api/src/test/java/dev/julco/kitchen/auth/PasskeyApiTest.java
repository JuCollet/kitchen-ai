package dev.julco.kitchen.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import dev.julco.kitchen.HouseholdFixture;
import dev.julco.kitchen.TestcontainersConfiguration;
import dev.julco.kitchen.user.AppUser;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

/** The account page lists and removes the person's own passkeys, never someone else's. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class PasskeyApiTest {

    @Autowired MockMvc mvc;
    @Autowired EntityManager em;
    @Autowired JdbcTemplate jdbc;

    @Test
    void lists_and_removes_the_persons_own_passkey() throws Exception {
        AppUser nina = HouseholdFixture.createUser(em, "Nina");
        addPasskey(nina, "handle-nina", "cred-nina-1");

        mvc.perform(get("/api/me/passkeys").with(signedIn(nina)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("cred-nina-1"))
                .andExpect(jsonPath("$[0].label").value("Kitchen 2026-12-12"));

        mvc.perform(delete("/api/me/passkeys/cred-nina-1").with(signedIn(nina)).with(csrf()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/me/passkeys").with(signedIn(nina)))
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void another_persons_passkey_is_invisible_and_cannot_be_removed() throws Exception {
        // Two people of two different households.
        AppUser nina = HouseholdFixture.createUser(em, "Nina");
        AppUser omar = HouseholdFixture.createUser(em, "Omar");
        addPasskey(nina, "handle-nina", "cred-nina-1");
        addPasskey(omar, "handle-omar", "cred-omar-1");

        mvc.perform(get("/api/me/passkeys").with(signedIn(omar)))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value("cred-omar-1"));

        // Someone else's passkey answers like one that does not exist (rule 2).
        mvc.perform(delete("/api/me/passkeys/cred-nina-1").with(signedIn(omar)).with(csrf()))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/me/passkeys/cred-unknown").with(signedIn(omar)).with(csrf()))
                .andExpect(status().isNotFound());
        assertThat(jdbc.queryForObject(
                        "select count(*) from user_credentials where credential_id = 'cred-nina-1'", Integer.class))
                .isEqualTo(1);
    }

    @Test
    void removing_needs_a_session_a_csrf_token_and_a_valid_id() throws Exception {
        AppUser nina = HouseholdFixture.createUser(em, "Nina");
        addPasskey(nina, "handle-nina", "cred-nina-1");

        mvc.perform(get("/api/me/passkeys")).andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/me/passkeys/cred-nina-1").with(csrf())).andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/me/passkeys/cred-nina-1").with(signedIn(nina))).andExpect(status().isForbidden());
        mvc.perform(delete("/api/me/passkeys/not*base64url").with(signedIn(nina)).with(csrf()))
                .andExpect(status().isBadRequest());
    }

    /** A passkey row as Spring Security writes it at registration. */
    private void addPasskey(AppUser user, String userHandle, String credentialId) {
        jdbc.update("insert into user_entities (id, name, display_name) values (?, ?, ?)",
                userHandle, user.getId().toString(), user.getId().toString());
        jdbc.update("""
                insert into user_credentials (credential_id, user_entity_user_id, public_key, backup_eligible,
                                              backup_state, label, created)
                values (?, ?, ?, true, true, 'Kitchen 2026-12-12', now())
                """, credentialId, userHandle, new byte[] {1});
    }

    private static RequestPostProcessor signedIn(AppUser user) {
        return oidcLogin().idToken(token -> token.subject(user.getId().toString()));
    }
}
