package dev.julco.kitchen.recipe;

import java.time.Instant;
import java.util.UUID;

/**
 * State of a recipe's publication: {@code sharedRecipeId} and {@code link} are null once it is
 * withdrawn; {@code signature} null when anonymous. {@code link} is the page to send to friends
 * (SharedRecipeLinks).
 */
public record PublicationView(
        UUID recipeId, UUID sharedRecipeId, boolean published, Instant publishedAt, Signature signature, String link) {}
