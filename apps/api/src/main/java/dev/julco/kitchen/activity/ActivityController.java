package dev.julco.kitchen.activity;

import dev.julco.kitchen.user.AuthenticatedUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Active users and households, for Kitchen's admins only (KITCHEN_ADMIN_USER_IDS). Anyone else,
 * signed in or not a member of any household, gets the same 404 as an unknown URL.
 */
@RestController
class ActivityController {

    private final ActivityService activity;

    ActivityController(ActivityService activity) {
        this.activity = activity;
    }

    @GetMapping("/api/admin/activity")
    ActivityReport report(AuthenticatedUser user) {
        return activity.report(user);
    }
}
