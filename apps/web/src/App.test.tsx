import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import { AppRoutes } from './App'

describe('AppRoutes', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('fr')
  })

  it('renders the home page in the current language', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Kitchen AI' })).toBeInTheDocument()
    expect(screen.getByText('Fonctionne avec')).toBeInTheDocument()
    for (const start of screen.getAllByRole('link', { name: 'Commencer' })) {
      expect(start).toHaveAttribute('href', '/oauth2/authorization/google')
    }
  })

  it('explains Kitchen below the first screen of the home page', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: 'Défiler pour en savoir plus' })).toHaveAttribute(
      'href',
      '#kitchen-explained',
    )
    expect(
      screen.getByRole('heading', { name: 'Votre carnet de recettes, rempli par votre IA' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Une mémoire pour votre IA' })).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Et pourquoi pas juste votre IA\u00a0?' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Composer les menus de la semaine' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('group', { name: '1 sur 7' })).toHaveTextContent(
      'Garde la tarte aux pommes de mamy dans Kitchen.',
    )
  })

  it('switches the language from the home page and remembers it', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Nederlands' }))

    expect(await screen.findByText('Werkt met')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nederlands' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(localStorage.getItem('kitchen.language')).toBe('nl')
    localStorage.removeItem('kitchen.language')
  })

  it('offers Google sign-in', () => {
    render(
      <MemoryRouter initialEntries={['/sign-in']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute(
      'href',
      '/oauth2/authorization/google',
    )
  })
})
