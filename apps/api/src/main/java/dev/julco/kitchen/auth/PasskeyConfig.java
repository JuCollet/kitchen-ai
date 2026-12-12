package dev.julco.kitchen.auth;

import dev.julco.kitchen.user.AppUser;
import dev.julco.kitchen.user.AuthenticatedUser;
import dev.julco.kitchen.user.UserService;
import java.util.Set;
import java.util.UUID;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcOperations;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.webauthn.api.ImmutablePublicKeyCredentialUserEntity;
import org.springframework.security.web.webauthn.api.PublicKeyCredentialCreationOptions.PublicKeyCredentialCreationOptionsBuilder;
import org.springframework.security.web.webauthn.api.PublicKeyCredentialRpEntity;
import org.springframework.security.web.webauthn.api.PublicKeyCredentialUserEntity;
import org.springframework.security.web.webauthn.management.JdbcPublicKeyCredentialUserEntityRepository;
import org.springframework.security.web.webauthn.management.JdbcUserCredentialRepository;
import org.springframework.security.web.webauthn.management.PublicKeyCredentialUserEntityRepository;
import org.springframework.security.web.webauthn.management.UserCredentialRepository;
import org.springframework.security.web.webauthn.management.WebAuthnRelyingPartyOperations;
import org.springframework.security.web.webauthn.management.Webauthn4JRelyingPartyOperations;

/**
 * Passkeys (WebAuthn): where they are stored, and what the person's phone or password manager
 * shows when one is created.
 *
 * <p>Spring Security keys a passkey account by the principal name, which in Kitchen is the user
 * id (a UUID), and by default also sends it as the name shown to the person ("save a passkey for
 * 0192f…?"). Kitchen keeps the UUID as the stored key (passkey sign-in turns it back into the
 * Kitchen account) but shows the person's email and name instead.
 *
 * <p>Declaring the {@link WebAuthnRelyingPartyOperations} bean replaces the one {@code
 * http.webAuthn()} would build: the relying party (id, name, origin) is therefore set here, not
 * in {@link SecurityConfig}.
 */
@Configuration
class PasskeyConfig {

    /** Shown by the phone or password manager as the site the passkey belongs to. */
    static final String RELYING_PARTY_NAME = "Kitchen";

    /** Passkeys stored in PostgreSQL (tables from migration V3) instead of in memory. */
    @Bean
    PublicKeyCredentialUserEntityRepository passkeyUserEntities(JdbcOperations jdbc) {
        return new JdbcPublicKeyCredentialUserEntityRepository(jdbc);
    }

    @Bean
    UserCredentialRepository passkeyCredentials(JdbcOperations jdbc) {
        return new JdbcUserCredentialRepository(jdbc);
    }

    @Bean
    WebAuthnRelyingPartyOperations passkeyRelyingParty(
            PublicKeyCredentialUserEntityRepository userEntities,
            UserCredentialRepository credentials,
            KitchenProperties kitchen,
            UserService users) {
        Webauthn4JRelyingPartyOperations operations = new Webauthn4JRelyingPartyOperations(
                userEntities,
                credentials,
                PublicKeyCredentialRpEntity.builder().id(kitchen.rpId()).name(RELYING_PARTY_NAME).build(),
                Set.of(kitchen.origin()));
        operations.setCustomizeCreationOptions(options -> showPersonInsteadOfUserId(options, userEntities, users));
        return operations;
    }

    /**
     * Called by Spring Security while it builds the registration options, on the request of the
     * signed-in person, after it has found or created their passkey account. Only the name shown
     * changes: the user handle ({@code user.id}, the random value the passkey stores and returns
     * at sign-in) stays the one Spring Security saved.
     */
    private static void showPersonInsteadOfUserId(
            PublicKeyCredentialCreationOptionsBuilder options,
            PublicKeyCredentialUserEntityRepository userEntities,
            UserService users) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null) {
            return;
        }
        PublicKeyCredentialUserEntity saved = userEntities.findByUsername(authentication.getName());
        if (saved == null) {
            return;
        }
        AppUser user = users.getUser(new AuthenticatedUser(UUID.fromString(authentication.getName())));
        options.user(ImmutablePublicKeyCredentialUserEntity.builder()
                .id(saved.getId())
                .name(user.getEmail())
                .displayName(user.getDisplayName())
                .build());
    }
}
