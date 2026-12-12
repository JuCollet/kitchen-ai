package dev.julco.kitchen.recipe;

import dev.julco.kitchen.common.InvalidInputException;
import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * The link a person sends to friends after publishing a recipe: {@code <public url>/r/<id>}. It
 * opens the recipe page of the site, and the MCP tools accept it in place of the id, so a friend
 * can paste it in their own AI.
 *
 * <p>Parsing is strict: a bare id, or a link to this site's {@code /r/<id>} page, nothing else.
 * A look-alike link to another site is refused rather than read as a Kitchen recipe.
 */
@Component
public class SharedRecipeLinks {

    /** Generous for a link of about 60 characters, and still small. */
    static final int MAX_LENGTH = 300;

    private static final Pattern UUID_TEXT =
            Pattern.compile("[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}");
    private static final Pattern RECIPE_PATH = Pattern.compile("/r/(" + UUID_TEXT.pattern() + ")/?");

    private final String publicUrl;
    private final String publicHost;

    SharedRecipeLinks(@Value("${kitchen.public-url}") String publicUrl) {
        this.publicUrl = publicUrl.endsWith("/") ? publicUrl.substring(0, publicUrl.length() - 1) : publicUrl;
        this.publicHost = URI.create(this.publicUrl).getHost().toLowerCase(Locale.ROOT);
    }

    public String link(UUID sharedRecipeId) {
        return publicUrl + "/r/" + sharedRecipeId;
    }

    /**
     * The shared recipe id in {@code idOrLink}: an id, or a link to this site's recipe page
     * (query and fragment ignored, http or https, any port: the AI may paste it slightly altered).
     *
     * @throws InvalidInputException with a message for the AI when it is neither
     */
    public UUID parse(String idOrLink) {
        String value = idOrLink == null ? "" : idOrLink.strip();
        if (value.isEmpty() || value.length() > MAX_LENGTH) {
            throw invalid();
        }
        if (UUID_TEXT.matcher(value).matches()) {
            return UUID.fromString(value);
        }
        try {
            URI uri = new URI(value);
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
            String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.ROOT);
            Matcher path = RECIPE_PATH.matcher(uri.getPath() == null ? "" : uri.getPath());
            if ((scheme.equals("https") || scheme.equals("http")) && host.equals(publicHost) && path.matches()) {
                return UUID.fromString(path.group(1));
            }
        } catch (URISyntaxException e) {
            // Not a link: same answer as any other unreadable value.
        }
        throw invalid();
    }

    private InvalidInputException invalid() {
        return new InvalidInputException("Expected a shared recipe id (from search_shared_recipes) or a Kitchen "
                + "recipe link like " + publicUrl + "/r/<id>.");
    }
}
