import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CookingView } from './CookingView'
import { messagesFor } from './messages'
import type { CookingRecipe } from './recipe'

const recipe: CookingRecipe = {
  recipeId: '0190a000-0000-7000-8000-000000000001',
  title: 'Curry de pois chiches',
  servings: 3,
  totalMinutes: 30,
  appliance: 'Ninja Speedi',
  ingredients: [
    { name: 'pois chiches', quantity: 600, unit: 'g' },
    { name: 'pâte de curry', quantity: 1.5, unit: 'c. à s.' },
  ],
  steps: [
    { text: "Mettre le riz et l'eau dans la cuve." },
    {
      text: 'Ajouter les pois chiches.',
      durationMin: 20,
      applianceMode: 'air_fry',
      temperature: 180,
    },
    { text: 'Servir.' },
  ],
}

function renderView(now: () => number, onRate = vi.fn()) {
  render(
    <CookingView
      recipe={recipe}
      t={messagesFor('fr')}
      locale="fr"
      fullscreen={null}
      onToggleFullscreen={vi.fn()}
      onRate={onRate}
      now={now}
    />,
  )
  return onRate
}

describe('CookingView', () => {
  it('walks through the steps with the appliance settings in words', () => {
    renderView(() => 0)
    expect(screen.getByText('Étape 1 sur 3')).toBeInTheDocument()
    expect(screen.queryByRole('timer')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /Suivante/ }))
    expect(screen.getByText('Ajouter les pois chiches.')).toBeInTheDocument()
    expect(screen.getByText('Air Fry · 180 °C')).toBeInTheDocument()
    expect(screen.getByRole('timer')).toHaveTextContent('20:00')

    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(screen.getByText('Étape 1 sur 3')).toBeInTheDocument()
  })

  it('shows the scaled quantities in the locale', () => {
    renderView(() => 0)
    expect(screen.getByText('600 g')).toBeInTheDocument()
    expect(screen.getByText('1,5 c. à s.')).toBeInTheDocument()
  })

  it('runs the timer, and keeps it running on the other steps', () => {
    vi.useFakeTimers()
    let now = 0
    renderView(() => now)
    fireEvent.click(screen.getByRole('button', { name: /Suivante/ }))

    fireEvent.click(screen.getByRole('button', { name: 'Lancer le minuteur' }))
    expect(screen.getByRole('button', { name: 'Mettre le minuteur en pause' })).toHaveClass(
      'kc-pause',
    )
    act(() => {
      now = 61_000
      vi.advanceTimersByTime(500)
    })
    expect(screen.getByRole('timer')).toHaveTextContent('18:59')

    fireEvent.click(screen.getByRole('button', { name: /Suivante/ }))
    expect(screen.getByRole('button', { name: /Étape 2 · 18:59/ })).toBeInTheDocument()
    vi.useRealTimers()
  })

  it('keeps counting past zero (+00:42), in red, to show how long ago the time was up', () => {
    vi.useFakeTimers()
    let now = 0
    renderView(() => now)
    fireEvent.click(screen.getByRole('button', { name: /Suivante/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Lancer le minuteur' }))
    act(() => {
      now = 20 * 60_000 + 42_000
      vi.advanceTimersByTime(500)
    })
    expect(screen.getByRole('timer')).toHaveTextContent('+00:42')
    expect(screen.getByRole('timer')).toHaveAccessibleName('Temps écoulé +00:42')
    expect(screen.getByRole('timer').closest('.kc-timer')).toHaveClass('kc-timer-up')
    vi.useRealTimers()
  })

  it('offers a red Stop past zero, which resets the timer', () => {
    vi.useFakeTimers()
    let now = 0
    renderView(() => now)
    fireEvent.click(screen.getByRole('button', { name: /Suivante/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Lancer le minuteur' }))
    act(() => {
      now = 20 * 60_000 + 5_000
      vi.advanceTimersByTime(500)
    })
    expect(screen.queryByRole('button', { name: 'Lancer le minuteur' })).toBeNull()
    const stop = screen.getByRole('button', { name: 'Arrêter le minuteur' })
    expect(stop).toHaveClass('kc-stop')
    expect(stop).toHaveTextContent('Arrêter')

    fireEvent.click(stop)
    expect(screen.getByRole('timer')).toHaveTextContent('20:00')
    expect(screen.getByRole('timer').closest('.kc-timer')).not.toHaveClass('kc-timer-up')
    expect(screen.getByRole('button', { name: 'Lancer le minuteur' })).toBeEnabled()
    vi.useRealTimers()
  })

  it('changes step with a horizontal swipe, not with a vertical scroll', () => {
    renderView(() => 0)
    const card = screen.getByText('Étape 1 sur 3').closest('section')!
    const swipe = (fromX: number, toX: number, toY = 100) => {
      fireEvent.touchStart(card, { touches: [{ clientX: fromX, clientY: 100 }] })
      fireEvent.touchEnd(card, { changedTouches: [{ clientX: toX, clientY: toY }] })
    }

    swipe(300, 100)
    expect(screen.getByText('Étape 2 sur 3')).toBeInTheDocument()
    swipe(100, 300)
    expect(screen.getByText('Étape 1 sur 3')).toBeInTheDocument()
    swipe(300, 230, 300)
    expect(screen.getByText('Étape 1 sur 3')).toBeInTheDocument()
  })

  it('ends with an offer to rate the recipe', () => {
    const onRate = renderView(() => 0)
    fireEvent.click(screen.getByRole('button', { name: /Suivante/ }))
    fireEvent.click(screen.getByRole('button', { name: /Suivante/ }))
    fireEvent.click(screen.getByRole('button', { name: /Terminé/ }))
    expect(screen.getByText('Bon appétit')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Noter la recette' }))
    expect(onRate).toHaveBeenCalled()
  })
})
