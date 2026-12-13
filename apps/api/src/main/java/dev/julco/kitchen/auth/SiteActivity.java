package dev.julco.kitchen.auth;

import dev.julco.kitchen.activity.ActivityService;
import dev.julco.kitchen.user.AuthenticatedUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.UUID;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Counts a signed-in person as active when the site calls the API for them (every page of the
 * site that needs a session does). Anonymous requests count for nobody. The MCP side is counted
 * by the tools themselves (ToolRunner), not by every request of an AI client.
 */
@Configuration
class SiteActivity implements WebMvcConfigurer {

    private final ActivityService activity;

    SiteActivity(ActivityService activity) {
        this.activity = activity;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new HandlerInterceptor() {
            @Override
            public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
                if (authentication != null
                        && authentication.isAuthenticated()
                        && !(authentication instanceof AnonymousAuthenticationToken)) {
                    activity.recordActivity(new AuthenticatedUser(UUID.fromString(authentication.getName())));
                }
                return true;
            }
        }).addPathPatterns("/api/**");
    }
}
