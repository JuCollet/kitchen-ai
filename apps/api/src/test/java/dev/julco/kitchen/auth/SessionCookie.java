package dev.julco.kitchen.auth;

import jakarta.servlet.http.Cookie;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/**
 * The browser's KITCHEN_SESSION cookie across MockMvc requests. Sessions live in PostgreSQL
 * (Spring Session): MockMvc's {@code MockHttpSession} is ignored, a session is found by its cookie
 * only, as in a real browser. Sign-in changes the session id (against session fixation): the
 * cookie is updated from every response that sets it.
 */
final class SessionCookie implements RequestPostProcessor {

    static final String NAME = "KITCHEN_SESSION";

    private Cookie cookie;

    /** A browser that already holds the cookie of this session id. */
    static SessionCookie of(String sessionId) {
        SessionCookie session = new SessionCookie();
        session.cookie = new Cookie(NAME, Base64.getEncoder().encodeToString(sessionId.getBytes(StandardCharsets.UTF_8)));
        return session;
    }

    @Override
    public MockHttpServletRequest postProcessRequest(MockHttpServletRequest request) {
        if (cookie != null) {
            request.setCookies(cookie);
        }
        return request;
    }

    /** Keeps the cookie the response sets, if any, like a browser. */
    ResultActions keep(ResultActions actions) {
        MvcResult result = actions.andReturn();
        Cookie set = result.getResponse().getCookie(NAME);
        if (set != null) {
            cookie = set.getMaxAge() == 0 ? null : new Cookie(NAME, set.getValue());
        }
        return actions;
    }

    /** The session id, as stored in spring_session.session_id (the cookie holds it in base64). */
    String sessionId() {
        return cookie == null ? null : new String(Base64.getDecoder().decode(cookie.getValue()), StandardCharsets.UTF_8);
    }
}
