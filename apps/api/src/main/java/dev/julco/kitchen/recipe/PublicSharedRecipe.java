package dev.julco.kitchen.recipe;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/**
 * A published recipe as its public page shows it to anyone holding the link, signed in or not:
 * only what the publication itself shows (the author only when it is signed), never the origin
 * household, the source recipe or the person who published it.
 */
public record PublicSharedRecipe(
        UUID id,
        String title,
        String language,
        String author,
        SharedRecipeContent content,
        BigDecimal averageRating,
        int ratingCount,
        Instant publishedAt,
        String link) {}
