package dev.julco.kitchen.auth;

import dev.julco.kitchen.user.AuthenticatedUser;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * The account page's passkey card: does this browser's passkey still belong to the account, and
 * removing it. Adding one goes through Spring Security's own /webauthn/register endpoints.
 */
@RestController
@RequestMapping("/api/me/passkeys")
class PasskeyController {

    private final PasskeyService passkeys;

    PasskeyController(PasskeyService passkeys) {
        this.passkeys = passkeys;
    }

    @GetMapping
    List<PasskeyService.Passkey> list(AuthenticatedUser authenticatedUser) {
        return passkeys.list(authenticatedUser);
    }

    @DeleteMapping("/{credentialId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(AuthenticatedUser authenticatedUser, @PathVariable String credentialId) {
        passkeys.delete(authenticatedUser, credentialId);
    }
}
