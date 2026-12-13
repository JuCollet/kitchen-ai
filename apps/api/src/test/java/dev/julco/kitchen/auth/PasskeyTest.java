package dev.julco.kitchen.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.webauthn4j.converter.AttestationObjectConverter;
import com.webauthn4j.converter.AuthenticatorDataConverter;
import com.webauthn4j.converter.util.ObjectConverter;
import com.webauthn4j.data.attestation.AttestationObject;
import com.webauthn4j.data.attestation.authenticator.AAGUID;
import com.webauthn4j.data.attestation.authenticator.AttestedCredentialData;
import com.webauthn4j.data.attestation.authenticator.AuthenticatorData;
import com.webauthn4j.data.attestation.authenticator.EC2COSEKey;
import com.webauthn4j.data.attestation.statement.COSEAlgorithmIdentifier;
import com.webauthn4j.data.attestation.statement.NoneAttestationStatement;
import dev.julco.kitchen.HouseholdFixture;
import dev.julco.kitchen.TestcontainersConfiguration;
import dev.julco.kitchen.user.AppUser;
import jakarta.persistence.EntityManager;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.security.Signature;
import java.security.spec.ECGenParameterSpec;
import java.util.Base64;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

/**
 * Passkey registration and sign-in end to end, with a software authenticator that answers like a
 * phone: a synced passkey (Google Password Manager, iCloud Keychain), "none" attestation, and the
 * JSON produced by the browser's {@code PublicKeyCredential.toJSON()} on mobile, extra fields
 * included.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class PasskeyTest {

    /** The test configuration's public URL (kitchen.public-url default). */
    private static final String ORIGIN = "http://localhost:5173";

    private static final String RP_ID = "localhost";

    @Autowired MockMvc mvc;
    @Autowired EntityManager em;
    @Autowired JdbcTemplate jdbc;

    @Test
    void the_phone_shows_the_persons_email_and_name_and_kitchen_never_the_user_id() throws Exception {
        AppUser user = HouseholdFixture.createUser(em, "Nina");

        mvc.perform(post("/webauthn/register/options").with(csrf()).with(signedIn(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.name").value(user.getEmail()))
                .andExpect(jsonPath("$.user.displayName").value("Nina"))
                .andExpect(jsonPath("$.rp.name").value("Kitchen"))
                .andExpect(jsonPath("$.rp.id").value(RP_ID));
    }

    @Test
    void the_user_handle_stays_the_same_across_registrations() throws Exception {
        AppUser user = HouseholdFixture.createUser(em, "Nina");

        String first = registrationOptions(user, new SessionCookie());
        String second = registrationOptions(user, new SessionCookie());

        assertThat(JsonPath.<String>read(second, "$.user.id")).isEqualTo(JsonPath.read(first, "$.user.id"));
    }

    @Test
    void a_passkey_created_on_a_phone_is_registered_then_signs_in_to_the_same_account() throws Exception {
        AppUser user = HouseholdFixture.createUser(em, "Nina");
        SoftwareAuthenticator phone = new SoftwareAuthenticator();

        // The challenges are kept in the session between the two requests of each ceremony.
        SessionCookie registration = new SessionCookie();
        String creationOptions = registrationOptions(user, registration);
        registration.keep(mvc.perform(post("/webauthn/register").with(registration).with(csrf()).with(signedIn(user))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(phone.register(creationOptions, "Kitchen 2026-12-12"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        SessionCookie signIn = new SessionCookie();
        String requestOptions = signIn.keep(mvc.perform(post("/webauthn/authenticate/options").with(signIn).with(csrf())))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        signIn.keep(mvc.perform(post("/login/webauthn").with(signIn).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(phone.signIn(requestOptions))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true));

        mvc.perform(get("/api/me").with(signIn))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value(user.getEmail()));
        // The session is stored in PostgreSQL under the Kitchen user id, never the email.
        assertThat(jdbc.queryForObject(
                        "select principal_name from spring_session where session_id = ?", String.class, signIn.sessionId()))
                .isEqualTo(user.getId().toString());
    }

    private String registrationOptions(AppUser user, SessionCookie session) throws Exception {
        return session.keep(mvc.perform(post("/webauthn/register/options").with(session).with(csrf()).with(signedIn(user))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
    }

    private static org.springframework.test.web.servlet.request.RequestPostProcessor signedIn(AppUser user) {
        return oidcLogin().idToken(token -> token.subject(user.getId().toString()));
    }

    /** A platform authenticator with one synced ES256 passkey, as on a phone. */
    private static final class SoftwareAuthenticator {

        // User present, user verified (fingerprint, face), backup eligible and backed up (synced).
        private static final byte UP = 0x01;
        private static final byte UV = 0x04;
        private static final byte BE = 0x08;
        private static final byte BS = 0x10;
        private static final byte AT = 0x40;

        private final ObjectConverter converter = new ObjectConverter();
        private final KeyPair keys;
        private final byte[] credentialId = new byte[32];
        private String userHandle;

        SoftwareAuthenticator() throws Exception {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("EC");
            generator.initialize(new ECGenParameterSpec("secp256r1"));
            keys = generator.generateKeyPair();
            new SecureRandom().nextBytes(credentialId);
        }

        /** What Chrome on Android sends for {@code navigator.credentials.create()}'s result. */
        String register(String creationOptions, String label) throws Exception {
            userHandle = JsonPath.read(creationOptions, "$.user.id");
            byte[] clientData = clientData("webauthn.create", JsonPath.read(creationOptions, "$.challenge"));
            AuthenticatorData<?> authenticatorData = new AuthenticatorData<>(
                    sha256(RP_ID.getBytes(StandardCharsets.UTF_8)),
                    (byte) (UP | UV | BE | BS | AT),
                    0,
                    new AttestedCredentialData(AAGUID.ZERO, credentialId,
                            EC2COSEKey.create(keys, COSEAlgorithmIdentifier.ES256)));
            @SuppressWarnings({"unchecked", "rawtypes"})
            byte[] attestationObject = new AttestationObjectConverter(converter)
                    .convertToBytes(new AttestationObject((AuthenticatorData) authenticatorData, new NoneAttestationStatement()));
            byte[] rawAuthenticatorData = new AuthenticatorDataConverter(converter).convert(authenticatorData);
            return """
                    {"publicKey": {"label": "%s", "credential": {
                      "id": "%s", "rawId": "%s", "type": "public-key",
                      "authenticatorAttachment": "platform",
                      "clientExtensionResults": {"credProps": {"rk": true}},
                      "response": {
                        "clientDataJSON": "%s", "attestationObject": "%s",
                        "authenticatorData": "%s", "publicKeyAlgorithm": -7,
                        "transports": ["hybrid", "internal"]
                      }
                    }}}
                    """.formatted(label, b64(credentialId), b64(credentialId), b64(clientData),
                    b64(attestationObject), b64(rawAuthenticatorData));
        }

        /** What Chrome on Android sends for {@code navigator.credentials.get()}'s result. */
        String signIn(String requestOptions) throws Exception {
            byte[] clientData = clientData("webauthn.get", JsonPath.read(requestOptions, "$.challenge"));
            byte[] authenticatorData = new AuthenticatorDataConverter(converter).convert(new AuthenticatorData<>(
                    sha256(RP_ID.getBytes(StandardCharsets.UTF_8)), (byte) (UP | UV | BE | BS), 0));
            Signature signer = Signature.getInstance("SHA256withECDSA");
            signer.initSign(keys.getPrivate());
            signer.update(authenticatorData);
            signer.update(sha256(clientData));
            return """
                    {"id": "%s", "rawId": "%s", "type": "public-key",
                     "authenticatorAttachment": "platform", "clientExtensionResults": {},
                     "response": {
                       "clientDataJSON": "%s", "authenticatorData": "%s",
                       "signature": "%s", "userHandle": "%s"
                     }}
                    """.formatted(b64(credentialId), b64(credentialId), b64(clientData), b64(authenticatorData),
                    b64(signer.sign()), userHandle);
        }

        private static byte[] clientData(String type, String challenge) {
            return """
                    {"type":"%s","challenge":"%s","origin":"%s","crossOrigin":false}"""
                    .formatted(type, challenge, ORIGIN)
                    .getBytes(StandardCharsets.UTF_8);
        }

        private static byte[] sha256(byte[] data) throws Exception {
            return MessageDigest.getInstance("SHA-256").digest(data);
        }

        private static String b64(byte[] bytes) {
            return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        }
    }
}
