package dev.julco.kitchen.auth;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.keygen.Base64StringKeyGenerator;
import org.springframework.security.crypto.keygen.StringKeyGenerator;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.ClientAuthenticationMethod;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2ErrorCodes;
import org.springframework.security.oauth2.core.OAuth2RefreshToken;
import org.springframework.security.oauth2.core.endpoint.OAuth2ParameterNames;
import org.springframework.security.oauth2.server.authorization.OAuth2TokenType;
import org.springframework.security.oauth2.server.authorization.authentication.OAuth2ClientAuthenticationToken;
import org.springframework.security.oauth2.server.authorization.client.RegisteredClient;
import org.springframework.security.oauth2.server.authorization.client.RegisteredClientRepository;
import org.springframework.security.oauth2.server.authorization.token.OAuth2TokenGenerator;
import org.springframework.security.web.authentication.AuthenticationConverter;

/**
 * Refresh tokens for public clients: AI apps that register without a secret
 * ({@code token_endpoint_auth_method: none}), like ChatGPT. Spring Authorization Server gives them
 * no refresh token, so their access would end with the one-hour access token and the person would
 * have to reconnect every hour.
 *
 * <p>The trade-off: a public client cannot prove who it is when it refreshes, so a stolen refresh
 * token could be used by whoever holds it. OAuth 2.1 (section 4.3.1) and the MCP authorization
 * spec allow refresh tokens for public clients when they are rotated, which Kitchen does: each
 * refresh token is used once, then replaced ({@code reuseRefreshTokens(false)}), a replaced one is
 * refused, it is tied to the client that received it, it expires after 30 days, and the person can
 * revoke the connection from their account page. Confidential clients keep Spring's own handling.
 */
final class PublicClientRefresh {

    private PublicClientRefresh() {}

    /**
     * Issues a refresh token to every client, public or confidential (Spring's own generator skips
     * public clients). Same format as Spring's: 96 random bytes, base64url.
     */
    static OAuth2TokenGenerator<OAuth2RefreshToken> refreshTokenGenerator(Clock clock) {
        StringKeyGenerator keys = new Base64StringKeyGenerator(Base64.getUrlEncoder().withoutPadding(), 96);
        return context -> {
            if (!OAuth2TokenType.REFRESH_TOKEN.equals(context.getTokenType())) {
                return null;
            }
            Instant issuedAt = clock.instant();
            Instant expiresAt = issuedAt.plus(context.getRegisteredClient().getTokenSettings().getRefreshTokenTimeToLive());
            return new OAuth2RefreshToken(keys.generateKey(), issuedAt, expiresAt);
        };
    }

    /**
     * Reads a refresh request that carries only a {@code client_id}: no secret, no Authorization
     * header, no client assertion. Anything else is left to Spring's converters (returns null).
     */
    static AuthenticationConverter converter() {
        return PublicClientRefresh::convert;
    }

    private static @Nullable Authentication convert(HttpServletRequest request) {
        if (!HttpMethod.POST.matches(request.getMethod())
                || !AuthorizationGrantType.REFRESH_TOKEN.getValue().equals(request.getParameter(OAuth2ParameterNames.GRANT_TYPE))
                || request.getHeader(HttpHeaders.AUTHORIZATION) != null
                || request.getParameter(OAuth2ParameterNames.CLIENT_SECRET) != null
                || request.getParameter(OAuth2ParameterNames.CLIENT_ASSERTION) != null) {
            return null;
        }
        String[] clientIds = request.getParameterValues(OAuth2ParameterNames.CLIENT_ID);
        if (clientIds == null || clientIds.length != 1 || clientIds[0].isBlank()) {
            throw new OAuth2AuthenticationException(OAuth2ErrorCodes.INVALID_REQUEST);
        }
        return new OAuth2ClientAuthenticationToken(clientIds[0], ClientAuthenticationMethod.NONE, null,
                Map.of(OAuth2ParameterNames.GRANT_TYPE, AuthorizationGrantType.REFRESH_TOKEN.getValue()));
    }

    /**
     * Accepts the client of such a request only if it registered as a public client and may use
     * refresh tokens. The refresh token itself is then checked by Spring: it must be the current
     * one of an authorization of this very client, and still valid.
     */
    static AuthenticationProvider provider(RegisteredClientRepository clients) {
        return new AuthenticationProvider() {
            @Override
            public @Nullable Authentication authenticate(Authentication authentication) {
                OAuth2ClientAuthenticationToken request = (OAuth2ClientAuthenticationToken) authentication;
                if (!ClientAuthenticationMethod.NONE.equals(request.getClientAuthenticationMethod())
                        || !AuthorizationGrantType.REFRESH_TOKEN.getValue()
                                .equals(request.getAdditionalParameters().get(OAuth2ParameterNames.GRANT_TYPE))) {
                    // Not ours: Spring's providers handle it (PKCE public clients, client secrets).
                    return null;
                }
                RegisteredClient client = clients.findByClientId(request.getPrincipal().toString());
                if (client == null
                        || !client.getClientAuthenticationMethods().contains(ClientAuthenticationMethod.NONE)
                        || !client.getAuthorizationGrantTypes().contains(AuthorizationGrantType.REFRESH_TOKEN)) {
                    throw new OAuth2AuthenticationException(OAuth2ErrorCodes.INVALID_CLIENT);
                }
                return new OAuth2ClientAuthenticationToken(client, ClientAuthenticationMethod.NONE, null);
            }

            @Override
            public boolean supports(Class<?> authentication) {
                return OAuth2ClientAuthenticationToken.class.isAssignableFrom(authentication);
            }
        };
    }
}
