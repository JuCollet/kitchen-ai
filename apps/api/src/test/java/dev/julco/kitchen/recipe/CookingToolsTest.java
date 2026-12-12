package dev.julco.kitchen.recipe;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;

import com.jayway.jsonpath.DocumentContext;
import com.nimbusds.jose.jwk.source.JWKSource;
import com.nimbusds.jose.proc.SecurityContext;
import dev.julco.kitchen.HouseholdFixture;
import dev.julco.kitchen.McpTestClient;
import dev.julco.kitchen.TestcontainersConfiguration;
import dev.julco.kitchen.mcp.McpApps;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

/** start_cooking: the recipe for the cooking view, its widget, and A/B isolation. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class CookingToolsTest {

    private static final String WIDGET = "ui://kitchen/cooking.html";

    @Autowired MockMvc mvc;
    @Autowired EntityManager em;
    @Autowired JWKSource<SecurityContext> jwkSource;

    McpTestClient mcp;
    HouseholdFixture a;
    HouseholdFixture b;

    @BeforeEach
    void createTwoHouseholds() {
        mcp = new McpTestClient(mvc, jwkSource);
        a = HouseholdFixture.create(em, "Alice");
        b = HouseholdFixture.create(em, "Bob");
    }

    @Test
    void the_recipe_comes_scaled_with_its_steps_and_a_short_text_for_the_model() throws Exception {
        // The fixture recipe: 600 g of chicken for 4, one air_fry step of 20 min at 200 °C.
        DocumentContext result = mcp.call(a.userId(), "start_cooking",
                "{\"recipeId\": \"%s\", \"servings\": 2}".formatted(a.recipeId()));

        assertThat(result.read("$.isError", Boolean.class)).isNotEqualTo(Boolean.TRUE);
        assertThat(result.read("$.structuredContent.recipe.title", String.class)).isEqualTo("Chicken Alice");
        assertThat(result.read("$.structuredContent.recipe.servings", Integer.class)).isEqualTo(2);
        assertThat(result.read("$.structuredContent.recipe.appliance", String.class)).isEqualTo("Speedi");
        assertThat(result.read("$.structuredContent.recipe.ingredients[0].quantity", Double.class)).isEqualTo(300.0);
        assertThat(result.read("$.structuredContent.recipe.steps[0].applianceMode", String.class)).isEqualTo("air_fry");
        assertThat(result.read("$.structuredContent.recipe.steps[0].durationMin", Integer.class)).isEqualTo(20);
        assertThat(result.read("$.structuredContent.recipe.steps[0].temperature", Integer.class)).isEqualTo(200);
        // The model is told the view shows the recipe, instead of getting it to write out again.
        String text = result.read("$.content[0].text");
        assertThat(text).contains("cooking view").contains("Do not write the recipe out again").doesNotContain("chicken");
    }

    @Test
    void without_servings_the_recipe_keeps_its_own() throws Exception {
        DocumentContext result = mcp.call(a.userId(), "start_cooking", "{\"recipeId\": \"%s\"}".formatted(a.recipeId()));
        assertThat(result.read("$.structuredContent.recipe.servings", Integer.class)).isEqualTo(4);
        assertThat(result.read("$.structuredContent.recipe.ingredients[0].quantity", Double.class)).isEqualTo(600.0);
    }

    @Test
    void servings_are_bounded() throws Exception {
        DocumentContext result = mcp.call(a.userId(), "start_cooking",
                "{\"recipeId\": \"%s\", \"servings\": 0}".formatted(a.recipeId()));
        assertThat(result.read("$.isError", Boolean.class)).isTrue();
        assertThat(result.read("$.content[0].text", String.class)).contains("servings");
    }

    @Test
    void another_households_recipe_is_not_found() throws Exception {
        DocumentContext result = mcp.call(b.userId(), "start_cooking", "{\"recipeId\": \"%s\"}".formatted(a.recipeId()));
        assertThat(result.read("$.isError", Boolean.class)).isTrue();
        assertThat(result.read("$.content[0].text", String.class)).contains("Recipe not found");
        assertThat(result.jsonString()).doesNotContain("Chicken Alice");
    }

    @Test
    void the_tool_declares_the_cooking_widget_and_the_widget_is_served() throws Exception {
        mcp.rpc(a.userId(), "tools/list", "{}")
                .andExpect(jsonPath("$.result.tools[?(@.name == 'start_cooking')]._meta.ui.resourceUri").value(hasItem(WIDGET)));
        mcp.rpc(a.userId(), "resources/read", "{\"uri\": \"%s\"}".formatted(WIDGET))
                .andExpect(jsonPath("$.result.contents[0].mimeType").value(McpApps.MIME_TYPE));
    }
}
