package dev.julco.kitchen.recipe;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * The free text of a publication, written for other households when publishing, in place of the
 * household's own summary, tags and source. Those are the household's notebook: they hold names
 * ("no chilli for Emma"), dates, rating history and remarks such as "to test", and are never
 * copied into a publication. Every field is optional: left out, the publication has none.
 * Same limits as a recipe (CLAUDE.md rule 4).
 */
public record PublicationText(
        @Size(max = 1000) String summary,
        @Size(max = 20) List<@NotBlank @Size(max = 40) String> tags,
        @Size(max = 500) String source) {

    static final PublicationText NONE = new PublicationText(null, null, null);

    String cleanSummary() {
        return blankToNull(summary);
    }

    List<String> cleanTags() {
        return tags == null ? List.of() : tags.stream().map(String::strip).distinct().toList();
    }

    String cleanSource() {
        return blankToNull(source);
    }

    private static String blankToNull(String text) {
        return text == null || text.isBlank() ? null : text.strip();
    }
}
