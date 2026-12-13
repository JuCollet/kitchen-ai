package dev.julco.kitchen.auth;

import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.BeanClassLoaderAware;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.context.properties.PropertyMapper;
import org.springframework.boot.session.autoconfigure.SessionTimeout;
import org.springframework.boot.web.server.Cookie;
import org.springframework.boot.web.server.autoconfigure.ServerProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.core.convert.support.GenericConversionService;
import org.springframework.core.serializer.support.DeserializingConverter;
import org.springframework.core.serializer.support.SerializingConverter;
import org.springframework.session.config.SessionRepositoryCustomizer;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;
import org.springframework.session.web.http.DefaultCookieSerializer;

/**
 * Browser sessions are stored in PostgreSQL by Spring Session JDBC (tables from migration V14),
 * configured by Spring Boot from {@code application.yaml}: same {@code KITCHEN_SESSION} cookie,
 * same 30-day timeout. Spring Security keeps using the standard {@code HttpSession}; a filter
 * placed before it reads and writes that session in the database instead of the server's memory.
 *
 * <p>The cookie and the timeout are built here from {@code server.servlet.session}, as Spring Boot
 * does on an embedded server, so that tests (MockMvc, which Spring Boot treats like a war
 * deployment and would give a {@code SESSION} cookie and a 30-minute timeout) run with exactly the
 * production cookie.
 *
 * <p>The other change to Spring Boot's setup: what happens when a stored attribute can no longer be
 * read back. Attributes (the signed-in person, a pending Google or passkey sign-in, a saved AI
 * authorization request) are stored with Java serialization; after an upgrade a class may have
 * changed and refuse old bytes. By default every request carrying that cookie would then fail
 * with a 500 until the session expired, 30 days later. Here the attribute is treated as absent
 * instead: the person is simply signed out and signs in again.
 */
@Configuration
@EnableConfigurationProperties(ServerProperties.class)
class BrowserSessions implements BeanClassLoaderAware {

    private static final Logger log = LoggerFactory.getLogger(BrowserSessions.class);

    private ClassLoader classLoader = BrowserSessions.class.getClassLoader();

    @Override
    public void setBeanClassLoader(ClassLoader classLoader) {
        this.classLoader = classLoader;
    }

    /** KITCHEN_SESSION, HttpOnly, Secure, SameSite=Lax: see server.servlet.session.cookie. */
    @Bean
    DefaultCookieSerializer cookieSerializer(ServerProperties server) {
        Cookie cookie = server.getServlet().getSession().getCookie();
        DefaultCookieSerializer serializer = new DefaultCookieSerializer();
        PropertyMapper map = PropertyMapper.get();
        map.from(cookie::getName).to(serializer::setCookieName);
        map.from(cookie::getDomain).to(serializer::setDomainName);
        map.from(cookie::getPath).to(serializer::setCookiePath);
        map.from(cookie::getHttpOnly).to(serializer::setUseHttpOnlyCookie);
        map.from(cookie::getSecure).to(serializer::setUseSecureCookie);
        map.from(cookie::getMaxAge).asInt(Duration::getSeconds).to(serializer::setCookieMaxAge);
        map.from(cookie::getSameSite).to(sameSite -> serializer.setSameSite(sameSite.attributeValue()));
        return serializer;
    }

    /** 30 days since the last request: see server.servlet.session.timeout. */
    @Bean
    SessionTimeout sessionTimeout(ServerProperties server) {
        return () -> server.getServlet().getSession().getTimeout();
    }

    @Bean
    SessionRepositoryCustomizer<JdbcIndexedSessionRepository> unreadableAttributesSignOut() {
        return repository -> repository.setConversionService(conversionService(classLoader));
    }

    static GenericConversionService conversionService(ClassLoader classLoader) {
        GenericConversionService conversions = new GenericConversionService();
        conversions.addConverter(Object.class, byte[].class, new SerializingConverter());
        conversions.addConverter(byte[].class, Object.class, unreadableAsAbsent(new DeserializingConverter(classLoader)));
        return conversions;
    }

    private static Converter<byte[], Object> unreadableAsAbsent(DeserializingConverter deserializer) {
        return bytes -> {
            try {
                return deserializer.convert(bytes);
            } catch (RuntimeException e) {
                // The exception type only: its message could quote stored values.
                log.warn("A stored session attribute could not be read back ({}); treated as absent",
                        e.getClass().getSimpleName());
                return null;
            }
        };
    }
}
