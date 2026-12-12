import { z } from 'zod'

// The recipe as start_cooking sends it (CookingRecipe in the API), checked on arrival: it goes
// through the AI host before reaching this code.
const stepSchema = z.object({
  text: z.string(),
  durationMin: z.number().nullish(),
  applianceMode: z.string().nullish(),
  temperature: z.number().nullish(),
})

const ingredientSchema = z.object({
  name: z.string(),
  quantity: z.number().nullish(),
  unit: z.string().nullish(),
  note: z.string().nullish(),
})

export const recipeSchema = z.object({
  recipeId: z.string(),
  title: z.string(),
  servings: z.number(),
  totalMinutes: z.number().nullish(),
  appliance: z.string().nullish(),
  ingredients: z.array(ingredientSchema),
  steps: z.array(stepSchema).min(1),
})

export type CookingRecipe = z.infer<typeof recipeSchema>
export type CookingStep = z.infer<typeof stepSchema>
export type CookingIngredient = z.infer<typeof ingredientSchema>

const toolResultSchema = z.object({ recipe: recipeSchema })

/** The recipe in a start_cooking result, or null if the result is not one. */
export function recipeOf(structuredContent: unknown): CookingRecipe | null {
  const parsed = toolResultSchema.safeParse(structuredContent)
  return parsed.success ? parsed.data.recipe : null
}

/** An appliance mode code as people read it: air_fry becomes "Air Fry". */
export function modeName(code: string): string {
  return code
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/** "Air Fry · 180 °C", or null when the step uses no appliance setting. */
export function stepSettings(step: CookingStep): string | null {
  const parts: string[] = []
  if (step.applianceMode) parts.push(modeName(step.applianceMode))
  if (step.temperature != null) parts.push(`${step.temperature} °C`)
  return parts.length ? parts.join(' · ') : null
}

/** "600 g", "1,5 c. à s.", "3": large amounts are rounded, small ones keep up to two decimals. */
export function amount(ingredient: CookingIngredient, locale: string): string | null {
  if (ingredient.quantity == null) return null
  const number = new Intl.NumberFormat(locale, {
    maximumFractionDigits: ingredient.quantity >= 10 ? 0 : 2,
  }).format(ingredient.quantity)
  return ingredient.unit ? `${number} ${ingredient.unit}` : number
}
