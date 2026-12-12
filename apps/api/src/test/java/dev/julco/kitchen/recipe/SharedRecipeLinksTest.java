package dev.julco.kitchen.recipe;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.julco.kitchen.common.InvalidInputException;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class SharedRecipeLinksTest {

    private static final UUID ID = UUID.fromString("0199a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b");
    private final SharedRecipeLinks links = new SharedRecipeLinks("https://kitchen.julco.dev");

    @Test
    void builds_and_reads_its_own_links() {
        String link = links.link(ID);
        assertThat(link).isEqualTo("https://kitchen.julco.dev/r/" + ID);
        assertThat(links.parse(link)).isEqualTo(ID);
        assertThat(links.parse(ID.toString())).isEqualTo(ID);
        assertThat(links.parse("HTTPS://Kitchen.Julco.Dev/r/" + ID + "/#steps")).isEqualTo(ID);
    }

    @Test
    void refuses_anything_else() {
        for (String other : new String[] {
            null, "", "   ", "https://kitchen.julco.dev.evil.example/r/" + ID, "https://evil.example/r/" + ID,
            "ftp://kitchen.julco.dev/r/" + ID, "https://kitchen.julco.dev/r/" + ID + "/extra",
            "https://kitchen.julco.dev/r/not-an-id", "https://kitchen.julco.dev/list/" + ID,
            "javascript:alert(1)", "https://kitchen.julco.dev/r/" + ID + "?" + "x".repeat(400)
        }) {
            assertThatThrownBy(() -> links.parse(other)).as(String.valueOf(other))
                    .isInstanceOf(InvalidInputException.class);
        }
    }
}
