import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { HomePage } from './HomePage'

const passkeys = vi.hoisted(() => ({
  passkeysSupported: vi.fn(() => true),
  passkeyUsedOnThisDevice: vi.fn(() => false),
  forgetPasskeyOnThisDevice: vi.fn(),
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

  it('starts Google sign-in directly in a browser without a passkey', () => {
    renderHome()
    // "Get started" is at the top of the page and again at the bottom.
    for (const start of screen.getAllByRole('link', { name: 'Get started' })) {
      expect(start).toHaveAttribute('href', '/oauth2/authorization/google')
    }
  })

  it('signs in with the passkey this browser remembers', async () => {
    passkeys.passkeyUsedOnThisDevice.mockReturnValue(true)
    passkeys.signInWithPasskey.mockResolvedValue(undefined)
    renderHome()

    fireEvent.click(screen.getAllByRole('button', { name: 'Get started' })[0])

    expect(passkeys.signInWithPasskey).toHaveBeenCalled()
    await vi.waitFor(() => expect(passkeys.forgetPasskeyOnThisDevice).not.toHaveBeenCalled())
  })

  it('forgets a passkey that fails, and goes on with Google', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    passkeys.passkeyUsedOnThisDevice.mockReturnValue(true)
    passkeys.signInWithPasskey.mockRejectedValue(new Error('cancelled'))
    renderHome()

    fireEvent.click(screen.getAllByRole('button', { name: 'Get started' })[0])

    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith('/oauth2/authorization/google'))
    expect(passkeys.forgetPasskeyOnThisDevice).toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it('goes to Google in a browser without passkey support', () => {
    passkeys.passkeyUsedOnThisDevice.mockReturnValue(true)
    passkeys.passkeysSupported.mockReturnValue(false)
    renderHome()
    // "Get started" is at the top of the page and again at the bottom.
    for (const start of screen.getAllByRole('link', { name: 'Get started' })) {
      expect(start).toHaveAttribute('href', '/oauth2/authorization/google')
    }
  })
})
