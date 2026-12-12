package dev.julco.kitchen.recipe;

import dev.julco.kitchen.mcp.McpApps;
import dev.julco.kitchen.mcp.ToolRunner;
import io.modelcontextprotocol.spec.McpSchema.CallToolResult;
import io.modelcontextprotocol.spec.McpSchema.ReadResourceResult;
import io.modelcontextprotocol.spec.McpSchema.TextResourceContents;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.ai.mcp.annotation.McpResource;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.ai.mcp.annotation.context.MetaProvider;
import org.springframework.stereotype.Component;

/**
 * The cooking view (MCP App): a recipe shown step by step, with timers, checkable ingredients and
 * the appliance settings. Kitchen draws it, so it looks the same whatever the AI does; the model
 * only gets a short text, so that it does not write the recipe out again next to it.
 */
@Component
class CookingTools {

    static final String WIDGET_URI = "ui://kitchen/cooking.html";

    private static final String NOT_FOUND =
            "Recipe not found in this household's book: use search_recipes to get the ids.";

    private final RecipeService recipes;
    private final ToolRunner runner;

    CookingTools(RecipeService recipes, ToolRunner runner) {
        this.recipes = recipes;
        this.runner = runner;
    }

    @McpTool(
            name = "start_cooking",
            title = "Show a recipe in cooking mode",
            description = """
                    Shows a recipe of the household's book in Kitchen's cooking view: one step at \
                    a time with large text, a timer on each step that has a duration, checkable \
                    ingredients scaled to the servings cooked, and the appliance settings. Use it \
                    whenever the person wants to see or cook a recipe of the book: they start \
                    cooking, they ask for a recipe ("tomorrow's recipe", "show me the curry", a \
                    meal of the menu), or the recipe of the day is chosen (save a new recipe with \
                    save_recipe first). The view \
                    shows the whole recipe: do not write it out again in your answer. When the \
                    person is done, offer to rate it (rate_recipe) and to update the pantry.""",
            metaProvider = WidgetToolMeta.class)
    CallToolResult startCooking(
            @McpToolParam(description = "Recipe id, from search_recipes or save_recipe.") UUID recipeId,
            @McpToolParam(required = false, description = "Number of servings cooked, 1 to 50; omit for the recipe's own.")
                    Integer servings) {
        return runner.run(NOT_FOUND, member -> new CookingResult(recipes.cooking(member, recipeId, servings)),
                result -> "Kitchen's cooking view now shows \"" + result.recipe().title() + "\" for "
                        + result.recipe().servings() + " servings, step by step with timers. Do not write the "
                        + "recipe out again; answer the person's questions about it if they ask (get_recipe has "
                        + "the details). When they are done, offer to rate it and to update the pantry.");
    }

    @McpResource(
            uri = WIDGET_URI,
            name = "cooking_widget",
            title = "Kitchen cooking mode",
            description = "A recipe step by step, with timers (MCP App).",
            mimeType = McpApps.MIME_TYPE,
            metaProvider = WidgetResourceMeta.class)
    ReadResourceResult widget() {
        return new ReadResourceResult(List.of(new TextResourceContents(
                WIDGET_URI, McpApps.MIME_TYPE, McpApps.widgetHtml("cooking.html"), McpApps.resourceMeta())));
    }

    /** What the widget receives. */
    record CookingResult(CookingRecipe recipe) {}

    /** Instantiated by reflection by Spring AI: needs a public no-argument constructor. */
    public static final class WidgetToolMeta implements MetaProvider {
        @Override
        public Map<String, Object> getMeta() {
            return McpApps.toolMeta(WIDGET_URI);
        }
    }

    public static final class WidgetResourceMeta implements MetaProvider {
        @Override
        public Map<String, Object> getMeta() {
            return McpApps.resourceMeta();
        }
    }
}
