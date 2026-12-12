import { describe, expect, it } from 'vitest'
import { amount, modeName, recipeOf, stepSettings } from './recipe'

describe('modeName', () => {
  it('turns a spec sheet code into words', () => {
    expect(modeName('air_fry')).toBe('Air Fry')
    expect(modeName('steam')).toBe('Steam')
    expect(modeName('steam_crisp')).toBe('Steam Crisp')
  })
})

describe('stepSettings', () => {
  it('joins the mode and the temperature', () => {
    expect(stepSettings({ text: '', applianceMode: 'air_fry', temperature: 180 })).toBe(
      'Air Fry · 180 °C',
    )
    expect(stepSettings({ text: '', applianceMode: 'steam' })).toBe('Steam')
    expect(stepSettings({ text: '' })).toBeNull()
  })
})

describe('amount', () => {
  it('formats in the locale, rounding large amounts', () => {
    expect(amount({ name: 'curry', quantity: 1.5, unit: 'c. à s.' }, 'fr')).toBe('1,5 c. à s.')
    expect(amount({ name: 'rice', quantity: 225.4, unit: 'g' }, 'en')).toBe('225 g')
    expect(amount({ name: 'eggs', quantity: 3 }, 'en')).toBe('3')
    expect(amount({ name: 'salt' }, 'en')).toBeNull()
  })
})

describe('recipeOf', () => {
  it('rejects a result that is not a recipe', () => {
    expect(recipeOf({ recipe: { title: 'x' } })).toBeNull()
    expect(recipeOf(undefined)).toBeNull()
  })
})
