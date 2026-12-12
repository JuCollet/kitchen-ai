package dev.julco.kitchen.recipe;

import dev.julco.kitchen.appliance.ApplianceMode;
import dev.julco.kitchen.appliance.ApplianceService;
import dev.julco.kitchen.appliance.ApplianceView;
import dev.julco.kitchen.common.Aisle;
import dev.julco.kitchen.common.InvalidInputException;
import dev.julco.kitchen.common.NotFoundException;
import dev.julco.kitchen.household.CurrentMember;
import dev.julco.kitchen.household.HouseholdService;
import dev.julco.kitchen.household.MemberSummary;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;

/**
 * The household's recipe book: recipes, ratings and search. Every read and write is filtered by
 * the current member's household (CLAUDE.md rule 1). A recipe linked to an appliance only uses
 * modes of its confirmed spec sheet (CLAUDE.md rule 5).
 */
@Service
@Validated
@Transactional
public class RecipeService {

    /** How many versions of a recipe are kept (CLAUDE.md rule 4: bounded). */
    static final int MAX_VERSIONS = 50;

    static final int MAX_CHANGE_NOTE = 300;

    private final RecipeRepository recipes;
    private final RecipeRatingRepository ratings;
    private final RecipeSearchQuery searchQuery;
    private final RecipeUsageQuery usage;
    private final RecipeVersionRepository versions;
    private final SharedRecipeRepository shared;
    private final ApplianceService appliances;
    private final HouseholdService households;

    public RecipeService(
            RecipeRepository recipes,
            RecipeRatingRepository ratings,
            RecipeSearchQuery searchQuery,
            RecipeUsageQuery usage,
            RecipeVersionRepository versions,
            SharedRecipeRepository shared,
            ApplianceService appliances,
            HouseholdService households) {
        this.recipes = recipes;
        this.ratings = ratings;
        this.searchQuery = searchQuery;
        this.usage = usage;
        this.versions = versions;
        this.shared = shared;
        this.appliances = appliances;
        this.households = households;
    }

    /** Creates a recipe, or edits one ({@code id} set): an edit is a new version. */
    public RecipeDetail save(@NotNull CurrentMember currentMember, @NotNull @Valid RecipeInput input) {
        return persist(currentMember, input, null);
    }

    /**
     * Same, with a note saying what changed ("olive oil replaced by rapeseed oil"), kept in the
     * recipe's history.
     */
    public RecipeDetail save(
            @NotNull CurrentMember currentMember,
            @NotNull @Valid RecipeInput input,
            @Size(max = MAX_CHANGE_NOTE) String changeNote) {
        return persist(currentMember, input, changeNote);
    }

    /**
     * Goes back to an earlier version: its content is saved again as a new version (history is
     * never rewritten, and ratings stay attached to the versions they judged). It goes through the
     * same checks as any save: if the appliance's sheet changed since, an old mode is refused with
     * the real ones (CLAUDE.md rule 5).
     */
    public RecipeDetail restore(@NotNull CurrentMember currentMember, @NotNull UUID recipeId, int version) {
        Recipe recipe = find(currentMember, recipeId);
        if (version == recipe.getVersion()) {
            throw new InvalidInputException("Version " + version + " is already the current version.");
        }
        RecipeSnapshot old = versions.findByHouseholdIdAndRecipeIdAndVersion(currentMember.householdId(), recipeId, version)
                .orElseThrow(() -> new InvalidInputException("Version " + version
                        + " of this recipe is not kept: use list_recipe_versions to see the available versions."))
                .getContent();
        RecipeInput input = new RecipeInput(
                recipeId,
                old.applianceId(),
                old.title(),
                old.summary(),
                (int) old.servings(),
                old.activeMinutes() == null ? null : old.activeMinutes().intValue(),
                old.totalMinutes() == null ? null : old.totalMinutes().intValue(),
                old.ingredients().stream()
                        .map(i -> new IngredientInput(i.name(), i.quantity(), i.unit(), i.aisle().code(), i.note()))
                        .toList(),
                old.steps(),
                old.tags(),
                old.nutritionEstimate(),
                old.benefits(),
                old.language(),
                old.source());
        return persist(currentMember, input, "Restored version " + version);
    }

    /** The recipe's kept versions, latest first, each with how it was rated. */
    @Transactional(readOnly = true)
    public RecipeVersionsView versions(@NotNull CurrentMember currentMember, @NotNull UUID recipeId) {
        Recipe recipe = find(currentMember, recipeId);
        Map<UUID, String> names = memberNames(currentMember);
        // Latest rating of each member, per version (the history is sorted latest first).
        Map<Integer, Map<UUID, Integer>> scores = new LinkedHashMap<>();
        ratings.findAllByHouseholdIdAndRecipeIdOrderByCookedAtDescIdDesc(currentMember.householdId(), recipeId)
                .forEach(rating -> scores
                        .computeIfAbsent(rating.getRecipeVersion(), ignored -> new LinkedHashMap<>())
                        .putIfAbsent(rating.getUserId(), (int) rating.getScore()));
        List<RecipeVersionsView.Version> list = versions
                .findAllByHouseholdIdAndRecipeIdOrderByVersionDesc(currentMember.householdId(), recipeId).stream()
                .map(v -> {
                    Map<UUID, Integer> byMember = scores.getOrDefault(v.getVersion(), Map.of());
                    BigDecimal score = byMember.isEmpty()
                            ? null
                            : BigDecimal.valueOf(byMember.values().stream().mapToInt(Integer::intValue).average().orElseThrow())
                                    .setScale(2, RoundingMode.HALF_UP);
                    return new RecipeVersionsView.Version(
                            v.getVersion(),
                            v.getVersion() == recipe.getVersion(),
                            v.getContent().title(),
                            v.getChangeNote(),
                            v.getCreatedBy() == null ? null : names.get(v.getCreatedBy()),
                            v.getCreatedAt(),
                            score,
                            byMember.size());
                })
                .toList();
        return new RecipeVersionsView(recipe.getId(), recipe.getTitle(), recipe.getVersion(), list);
    }

    @Transactional(readOnly = true)
    public RecipeVersionDetail version(@NotNull CurrentMember currentMember, @NotNull UUID recipeId, int version) {
        Recipe recipe = find(currentMember, recipeId);
        RecipeVersion v = versions.findByHouseholdIdAndRecipeIdAndVersion(currentMember.householdId(), recipeId, version)
                .orElseThrow(() -> new InvalidInputException("Version " + version
                        + " of this recipe is not kept: use list_recipe_versions to see the available versions."));
        return new RecipeVersionDetail(recipeId, version, version == recipe.getVersion(), v.getChangeNote(),
                v.getCreatedAt(), v.getContent());
    }

    private RecipeDetail persist(CurrentMember currentMember, RecipeInput input, String changeNote) {
        RecipeContent content = content(currentMember, input);
        Recipe recipe;
        if (input.id() == null) {
            recipe = new Recipe(
                    currentMember.householdId(),
                    content.applianceId(),
                    currentMember.userId(),
                    content.title(),
                    content.servings(),
                    content.ingredients(),
                    content.steps(),
                    content.language());
            recipe.apply(content);
        } else {
            recipe = find(currentMember, input.id());
            recipe.edit(content);
        }
        Recipe saved = recipes.save(recipe);
        keepVersion(currentMember, saved, content, changeNote);
        return detail(currentMember, saved);
    }

    /** Every saved version is kept, up to the last {@value #MAX_VERSIONS}. */
    private void keepVersion(CurrentMember currentMember, Recipe recipe, RecipeContent content, String changeNote) {
        versions.save(new RecipeVersion(currentMember.householdId(), recipe.getId(), recipe.getVersion(),
                RecipeSnapshot.of(content), blankToNull(changeNote), currentMember.userId()));
        if (recipe.getVersion() > MAX_VERSIONS) {
            versions.deleteOlderByHouseholdId(currentMember.householdId(), recipe.getId(),
                    recipe.getVersion() - MAX_VERSIONS + 1);
        }
    }

    @Transactional(readOnly = true)
    public RecipeDetail get(@NotNull CurrentMember currentMember, @NotNull UUID recipeId) {
        return detail(currentMember, find(currentMember, recipeId));
    }

    @Transactional(readOnly = true)
    public RecipeSearchPage search(@NotNull CurrentMember currentMember, @NotNull @Valid RecipeSearch criteria) {
        return searchQuery.search(currentMember.householdId(), currentMember.userId(), criteria);
    }

    /**
     * The recipe ready to cook, for the cooking view: ingredient quantities scaled from the recipe's
     * servings to {@code servings} (the recipe's own when null).
     */
    @Transactional(readOnly = true)
    public CookingRecipe cooking(
            @NotNull CurrentMember currentMember, @NotNull UUID recipeId, @Min(1) @Max(50) Integer servings) {
        RecipeDetail recipe = get(currentMember, recipeId);
        int cooked = servings == null ? recipe.servings() : servings;
        BigDecimal factor = BigDecimal.valueOf(cooked)
                .divide(BigDecimal.valueOf(recipe.servings()), 6, RoundingMode.HALF_UP);
        return new CookingRecipe(
                recipe.id(),
                recipe.version(),
                recipe.title(),
                cooked,
                recipe.activeMinutes(),
                recipe.totalMinutes(),
                recipe.appliance() == null ? null : recipe.appliance().name(),
                recipe.ingredients().stream()
                        .map(i -> new CookingRecipe.Ingredient(
                                i.name(),
                                i.quantity() == null ? null : i.quantity().multiply(factor).setScale(2, RoundingMode.HALF_UP),
                                i.unit(),
                                i.note()))
                        .toList(),
                recipe.steps().stream()
                        .map(s -> new CookingRecipe.Step(s.text(), s.durationMin(), s.applianceMode(), s.temperature()))
                        .toList());
    }

    /** Adds a rating to the history: each time the recipe is cooked, the person may rate it again. */
    public RatingView rate(@NotNull CurrentMember currentMember, @NotNull @Valid RatingInput input) {
        Recipe recipe = find(currentMember, input.recipeId());
        Instant cookedAt = input.cookedOn() == null
                ? Instant.now()
                : input.cookedOn().atTime(LocalTime.NOON).toInstant(ZoneOffset.UTC);
        RecipeRating rating = ratings.save(new RecipeRating(
                currentMember.householdId(),
                recipe.getId(),
                recipe.getVersion(),
                currentMember.userId(),
                input.score().shortValue(),
                blankToNull(input.comment()),
                blankToNull(input.adjustments()),
                cookedAt));
        return view(rating, currentMember, memberNames(currentMember));
    }

    /**
     * Short descriptions of recipes of the household's book, by id. A recipe of another household
     * is simply absent, exactly like a recipe that does not exist.
     */
    @Transactional(readOnly = true)
    public Map<UUID, RecipeBrief> briefs(@NotNull CurrentMember currentMember, @NotNull Collection<UUID> recipeIds) {
        if (recipeIds.isEmpty()) {
            return Map.of();
        }
        return recipes.findAllByHouseholdIdAndIdIn(currentMember.householdId(), recipeIds).stream()
                .collect(Collectors.toMap(Recipe::getId, recipe -> new RecipeBrief(
                        recipe.getId(), recipe.getTitle(), recipe.getApplianceId(), recipe.getServings())));
    }

    /**
     * Deletes a recipe of the household, in two steps. Without confirmation, nothing is deleted:
     * the result says what would go with it, for the AI to show the person. With confirmation (the
     * person said yes), the recipe goes with its ratings (database cascade) and its meals in the
     * household's menus, and its publication is withdrawn; copies other households imported stay
     * theirs. A recipe of another household is a 404 at both steps (CLAUDE.md rule 2).
     */
    public RecipeDeletion delete(@NotNull CurrentMember currentMember, @NotNull UUID recipeId, boolean confirmedByUser) {
        Recipe recipe = find(currentMember, recipeId);
        UUID householdId = currentMember.householdId();
        int ratingCount = usage.ratings(householdId, recipe.getId());
        int meals = usage.menuMeals(householdId, recipe.getId());
        boolean published = shared
                .findBySourceRecipeIdAndOriginHouseholdIdAndWithdrawnAtIsNull(recipe.getId(), householdId)
                .isPresent();
        if (!confirmedByUser) {
            return new RecipeDeletion(recipe.getId(), recipe.getTitle(), false, ratingCount, meals, published,
                    "Nothing was deleted. Tell the person what deleting this recipe removes (its ratings, its "
                            + "meals in menus, its publication), ask them to confirm explicitly, then call "
                            + "delete_recipe again with confirmedByUser true.");
        }
        usage.deleteMenuMeals(householdId, recipe.getId());
        shared.withdrawLive(recipe.getId(), householdId, Instant.now());
        recipes.deleteByHouseholdIdAndId(householdId, recipe.getId());
        return new RecipeDeletion(recipe.getId(), recipe.getTitle(), true, ratingCount, meals, published,
                "The recipe was deleted.");
    }

    private Recipe find(CurrentMember currentMember, UUID recipeId) {
        return recipes.findByIdAndHouseholdId(recipeId, currentMember.householdId())
                .orElseThrow(NotFoundException::new);
    }

    private RecipeContent content(CurrentMember currentMember, RecipeInput input) {
        List<Ingredient> ingredients = input.ingredients().stream()
                .map(i -> new Ingredient(
                        i.name().strip(),
                        i.quantity(),
                        blankToNull(i.unit()),
                        i.aisle() == null ? Aisle.OTHER : Aisle.fromCode(i.aisle()),
                        blankToNull(i.note())))
                .toList();
        List<RecipeStep> steps = input.steps().stream()
                .map(s -> new RecipeStep(s.text().strip(), s.durationMin(), blankToNull(s.applianceMode()), s.temperature()))
                .toList();
        checkApplianceModes(currentMember, input.applianceId(), steps);
        return new RecipeContent(
                input.applianceId(),
                input.title().strip(),
                blankToNull(input.summary()),
                input.servings().shortValue(),
                toShort(input.activeMinutes()),
                toShort(input.totalMinutes()),
                ingredients,
                steps,
                lowercaseUnique(input.tags()),
                input.nutritionEstimate(),
                unique(input.benefits()),
                input.language() == null ? currentMember.language() : input.language(),
                blankToNull(input.source()));
    }

    /**
     * CLAUDE.md rule 5: the sheet confirmed by the household is the only source of truth. The
     * errors list the real modes, so that the AI can fix the recipe instead of guessing again.
     */
    private void checkApplianceModes(CurrentMember currentMember, UUID applianceId, List<RecipeStep> steps) {
        if (applianceId == null) {
            for (int i = 0; i < steps.size(); i++) {
                if (steps.get(i).applianceMode() != null) {
                    throw new InvalidInputException("Step " + (i + 1) + " uses the appliance mode "
                            + steps.get(i).applianceMode() + ", but the recipe is not linked to an appliance: "
                            + "set applianceId, or remove appliance_mode for a classic recipe.");
                }
            }
            return;
        }
        ApplianceView appliance;
        try {
            appliance = appliances.get(currentMember, applianceId);
        } catch (NotFoundException e) {
            throw new InvalidInputException(
                    "Appliance not found in this household: use list_appliances to get the ids.");
        }
        Map<String, ApplianceMode> modes = appliance.spec().modes().stream()
                .collect(Collectors.toMap(ApplianceMode::name, Function.identity(), (a, b) -> a, LinkedHashMap::new));
        for (int i = 0; i < steps.size(); i++) {
            RecipeStep step = steps.get(i);
            if (step.applianceMode() == null) {
                continue;
            }
            ApplianceMode mode = modes.get(step.applianceMode());
            if (mode == null) {
                throw new InvalidInputException("Step " + (i + 1) + " uses the mode " + step.applianceMode()
                        + ", which is not in the confirmed spec sheet of " + appliance.name() + ". Its modes are: "
                        + String.join(", ", modes.keySet()) + ". Use one of them, or change the step.");
            }
            Integer temperature = step.temperature();
            if (temperature != null
                    && ((mode.tempMin() != null && temperature < mode.tempMin())
                            || (mode.tempMax() != null && temperature > mode.tempMax()))) {
                throw new InvalidInputException("Step " + (i + 1) + ": " + temperature + " °C is outside the range of "
                        + "the mode " + mode.name() + " of " + appliance.name() + " (" + range(mode) + ").");
            }
        }
    }

    private RecipeDetail detail(CurrentMember currentMember, Recipe recipe) {
        Map<UUID, String> names = memberNames(currentMember);
        List<RecipeRating> history =
                ratings.findAllByHouseholdIdAndRecipeIdOrderByCookedAtDescIdDesc(currentMember.householdId(), recipe.getId());
        // Latest rating of each member (the history is sorted latest first).
        Map<UUID, RecipeRating> latest = new LinkedHashMap<>();
        history.forEach(rating -> latest.putIfAbsent(rating.getUserId(), rating));
        RecipeRating mine = latest.get(currentMember.userId());
        BigDecimal householdScore = latest.isEmpty()
                ? null
                : BigDecimal.valueOf(latest.values().stream().mapToInt(RecipeRating::getScore).average().orElseThrow())
                        .setScale(2, RoundingMode.HALF_UP);
        ApplianceView appliance = recipe.getApplianceId() == null
                ? null
                : appliances.get(currentMember, recipe.getApplianceId());
        return new RecipeDetail(
                recipe.getId(),
                recipe.getTitle(),
                recipe.getSummary(),
                recipe.getServings(),
                toInteger(recipe.getActiveMinutes()),
                toInteger(recipe.getTotalMinutes()),
                recipe.getIngredients(),
                recipe.getSteps(),
                recipe.getTags(),
                recipe.getNutritionEstimate(),
                recipe.getBenefits(),
                recipe.getLanguage(),
                recipe.getSource(),
                recipe.getVersion(),
                recipe.getUpdatedAt(),
                appliance,
                mine == null ? null : (int) mine.getScore(),
                householdScore,
                searchQuery.lastCookedAt(currentMember.householdId(), recipe.getId()),
                history.stream().map(rating -> view(rating, currentMember, names)).toList());
    }

    private Map<UUID, String> memberNames(CurrentMember currentMember) {
        return households.listMembers(currentMember).stream()
                .collect(Collectors.toMap(MemberSummary::userId, MemberSummary::displayName));
    }

    private static RatingView view(RecipeRating rating, CurrentMember currentMember, Map<UUID, String> names) {
        return new RatingView(
                names.getOrDefault(rating.getUserId(), "?"),
                rating.getUserId().equals(currentMember.userId()),
                rating.getScore(),
                rating.getComment(),
                rating.getAdjustments(),
                rating.getCookedAt(),
                rating.getRecipeVersion());
    }

    private static String range(ApplianceMode mode) {
        return (mode.tempMin() == null ? "?" : mode.tempMin()) + " to " + (mode.tempMax() == null ? "?" : mode.tempMax())
                + " °C";
    }

    private static List<String> lowercaseUnique(List<String> values) {
        if (values == null) {
            return List.of();
        }
        return values.stream().map(v -> v.strip().toLowerCase(Locale.ROOT)).distinct().toList();
    }

    private static List<String> unique(List<String> values) {
        if (values == null) {
            return List.of();
        }
        List<String> result = new ArrayList<>();
        values.stream().map(String::strip).filter(v -> result.stream().noneMatch(v::equalsIgnoreCase)).forEach(result::add);
        return List.copyOf(result);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }

    private static Short toShort(Integer value) {
        return value == null ? null : value.shortValue();
    }

    private static Integer toInteger(Short value) {
        return value == null ? null : value.intValue();
    }
}
