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

    expect(screen.getByRole('img', { name: 'Mochi' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /^Voici Mochi, votre chef particulier\.$/,
    )
    expect(screen.getByText('Fonctionne avec')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /^C'est parti/ })[0]).toHaveAttribute(
      'href',
      '/oauth2/authorization/google',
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
