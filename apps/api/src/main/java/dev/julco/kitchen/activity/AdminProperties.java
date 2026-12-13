package dev.julco.kitchen.activity;

import java.util.List;
import java.util.UUID;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * @param userIds Kitchen user ids allowed to read the activity counts (KITCHEN_ADMIN_USER_IDS,
 *     comma-separated). Empty by default: nobody.
 */
@ConfigurationProperties("kitchen.admin")
public record AdminProperties(List<UUID> userIds) {

    public AdminProperties {
        userIds = userIds == null ? List.of() : List.copyOf(userIds);
    }
}
