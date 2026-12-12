package dev.julco.kitchen.auth;

import dev.julco.kitchen.common.NotFoundException;
import dev.julco.kitchen.user.AuthenticatedUser;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.jdbc.core.JdbcOperations;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;

/**
 * The signed-in person's passkeys, for the account page: which ones the account has, and
 * removing one. Spring Security writes these tables (migration V3); this service only reads them
 * and deletes from them, always filtered by the person's own account ({@code app_user_id}), so
 * that a passkey of someone else is indistinguishable from one that does not exist.
 *
 * <p>Plain SQL rather than Spring Security's {@code UserCredentialRepository}: that one finds and
 * deletes a passkey by its id alone, with no owner filter.
 */
@Service
@Validated
@Transactional
public class PasskeyService {

    private final JdbcOperations jdbc;

    PasskeyService(JdbcOperations jdbc) {
        this.jdbc = jdbc;
    }

    /** A passkey of the account. {@code id} is the credential id as the browser gives it (base64url). */
    public record Passkey(String id, String label) {}

    @Transactional(readOnly = true)
    public List<Passkey> list(@NotNull AuthenticatedUser user) {
        return jdbc.query("""
                select c.credential_id, c.label
                from user_credentials c
                join user_entities e on e.id = c.user_entity_user_id
                where e.app_user_id = ?
                order by c.created
                """,
                (row, i) -> new Passkey(row.getString("credential_id"), row.getString("label")),
                user.userId());
    }

    /** Removes one of the account's passkeys. Unknown or someone else's: not found. */
    public void delete(
            @NotNull AuthenticatedUser user,
            @NotNull @Size(min = 1, max = 1000) @Pattern(regexp = "[A-Za-z0-9_-]+") String credentialId) {
        int deleted = jdbc.update("""
                delete from user_credentials c
                using user_entities e
                where e.id = c.user_entity_user_id
                  and e.app_user_id = ?
                  and c.credential_id = ?
                """,
                user.userId(), credentialId);
        if (deleted == 0) {
            throw new NotFoundException();
        }
    }
}
