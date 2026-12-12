import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { HomePage } from './HomePage'

const passkeys = vi.hoisted(() => ({
  passkeysSupported: vi.fn(() => true),
  passkeyUsedOnThisDevice: vi.fn(() => false),
  signInWithPasskey: vi.fn<() => Promise<string | undefined>>(),
}))
vi.mock('@/lib/passkeys', () => passkeys)

function renderHome() {
  return render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )
}

describe('HomePage', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
  })

  afterEach(() => {
    vi.clearAllMocks()
    passkeys.passkeysSupported.mockReturnValue(true)
    passkeys.passkeyUsedOnThisDevice.mockReturnValue(false)
  })

  it('starts Google sign-in directly, without an intermediate page', () => {
    renderHome()
    expect(screen.getByRole('link', { name: 'Get started' })).toHaveAttribute(
      'href',
      '/oauth2/authorization/google',
    )
  })

  it('offers no passkey sign-in in a browser where no passkey was used', () => {
    renderHome()
    expect(screen.queryByRole('button', { name: 'Sign in with a passkey' })).not.toBeInTheDocument()
  })

  it('offers no passkey sign-in in a browser without passkey support', () => {
    passkeys.passkeyUsedOnThisDevice.mockReturnValue(true)
    passkeys.passkeysSupported.mockReturnValue(false)
    renderHome()
    expect(screen.queryByRole('button', { name: 'Sign in with a passkey' })).not.toBeInTheDocument()
  })

  it('offers passkey sign-in where a passkey was used, and says when it fails', async () => {
    passkeys.passkeyUsedOnThisDevice.mockReturnValue(true)
    passkeys.signInWithPasskey.mockRejectedValue(new Error('cancelled'))
    renderHome()

    fireEvent.click(screen.getByRole('button', { name: 'Sign in with a passkey' }))

    expect(passkeys.signInWithPasskey).toHaveBeenCalled()
    expect(await screen.findByRole('alert')).toHaveTextContent('Passkey sign-in failed.')
  })
})
