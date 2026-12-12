package dev.julco.kitchen.recipe;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/**
 * A recipe as the cooking view shows it: quantities already scaled to the servings being cooked,
 * steps with their duration and appliance settings. {@code applianceMode} is the code of the
 * appliance's spec sheet (for example air_fry); the widget shows it as "Air Fry".
 */
public record CookingRecipe(
        UUID recipeId,
        int version,
        String title,
        int servings,
        Integer activeMinutes,
        Integer totalMinutes,
        String appliance,
        List<Ingredient> ingredients,
        List<Step> steps) {

    public record Ingredient(String name, BigDecimal quantity, String unit, String note) {}

    public record Step(String text, Integer durationMin, String applianceMode, Integer temperature) {}
}
