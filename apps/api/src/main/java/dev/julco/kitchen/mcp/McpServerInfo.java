package dev.julco.kitchen.mcp;

import io.modelcontextprotocol.spec.McpSchema.Icon;
import io.modelcontextprotocol.spec.McpSchema.Implementation;
import java.util.List;
import org.springframework.ai.mcp.customizer.McpStatelessSyncServerCustomizer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * What Kitchen tells AI clients about itself at initialisation (serverInfo): beyond the name and
 * version of the Spring AI properties, a display title, the website and the Mochi icon (MCP spec
 * 2025-11-25, Implementation.icons). Clients that support it show the icon next to the connector;
 * the others fall back on the site's favicon, the same image.
 */
@Configuration(proxyBeanMethods = false)
class McpServerInfo {

    @Bean
    McpStatelessSyncServerCustomizer kitchenServerInfo(
            @Value("${spring.ai.mcp.server.name}") String name,
            @Value("${spring.ai.mcp.server.version}") String version,
            @Value("${kitchen.public-url}") String publicUrl) {
        // The SVG for clients that draw it, PNGs for the others (the same "m." on yellow).
        List<Icon> icons = List.of(
                new Icon(publicUrl + "/favicon.svg", "image/svg+xml", List.of("any"), null),
                new Icon(publicUrl + "/icon-512.png", "image/png", List.of("512x512"), null),
                new Icon(publicUrl + "/icon-192.png", "image/png", List.of("192x192"), null));
        Implementation info = new Implementation(
                name, "Kitchen", version, "The cooking memory of your household.", icons, publicUrl);
        return specification -> specification.serverInfo(info);
    }
}
