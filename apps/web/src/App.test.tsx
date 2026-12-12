import { render, screen } from '@testing-library/react'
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
    expect(screen.getByRole('link', { name: 'Commencer' })).toHaveAttribute('href', '/sign-in')
    expect(screen.getByRole('link', { name: 'En savoir plus' })).toHaveAttribute('href', '/about')
  })

  it('explains Kitchen on the about page, with a way back and the same way in', () => {
    render(
      <MemoryRouter initialEntries={['/about']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Votre carnet de recettes, rempli par votre IA',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Composer les menus de la semaine' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Kitchen est gratuit/)).toBeInTheDocument()
    for (const start of screen.getAllByRole('link', { name: 'Commencer' })) {
      expect(start).toHaveAttribute('href', '/sign-in')
    }
    for (const back of screen.getAllByRole('link', { name: 'Retour' })) {
      expect(back).toHaveAttribute('href', '/')
    }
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
