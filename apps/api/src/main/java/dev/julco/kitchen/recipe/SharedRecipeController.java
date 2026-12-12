package dev.julco.kitchen.recipe;

import java.time.Duration;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/**
 * Site API for the public page of a published recipe ({@code /r/:id}, the link sent to friends).
 * Public route (SecurityConfig): one recipe by its id, never a list. Withdrawn or unknown: 404.
 */
@RestController
class SharedRecipeController {

    private final SharingService sharing;

    SharedRecipeController(SharingService sharing) {
        this.sharing = sharing;
    }

    @GetMapping("/api/shared-recipes/{id}")
    ResponseEntity<PublicSharedRecipe> get(@PathVariable UUID id) {
        return ResponseEntity.ok()
                // Short: a withdrawn recipe disappears quickly, even from shared caches.
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(1)).cachePublic())
                // Reachable by link only, never listed by search engines.
                .header("X-Robots-Tag", "noindex")
                .body(sharing.getPublic(id));
    }
}
