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

  it('explains Mochi below the first screen, with conversations that talk to Mochi', () => {
    renderHome()
    expect(screen.getByRole('heading', { name: 'Just ask Mochi' })).toBeInTheDocument()
    expect(
      screen.getByText('Mochi, plan this week’s menu. Light, and quick on Tuesday.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Why not just use your AI?' })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: "Let's go!" })).toHaveLength(2)
  })

  it('introduces Mochi', () => {
    renderHome()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Meet Mochi, your own private chef.',
    )
  })

  it('starts Google sign-in directly in a browser without a passkey', () => {
    renderHome()
    expect(screen.getAllByRole('link', { name: "Let's go!" })[0]).toHaveAttribute(
      'href',
      '/oauth2/authorization/google',
    )
  })

  it('signs in with the passkey this browser remembers', async () => {
    passkeys.passkeyUsedOnThisDevice.mockReturnValue(true)
    passkeys.signInWithPasskey.mockResolvedValue(undefined)
    renderHome()

    fireEvent.click(screen.getAllByRole('button', { name: "Let's go!" })[0])

    expect(passkeys.signInWithPasskey).toHaveBeenCalled()
    await vi.waitFor(() => expect(passkeys.forgetPasskeyOnThisDevice).not.toHaveBeenCalled())
  })

  it('forgets a passkey that fails, and goes on with Google', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    passkeys.passkeyUsedOnThisDevice.mockReturnValue(true)
    passkeys.signInWithPasskey.mockRejectedValue(new Error('cancelled'))
    renderHome()

    fireEvent.click(screen.getAllByRole('button', { name: "Let's go!" })[0])

    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith('/oauth2/authorization/google'))
    expect(passkeys.forgetPasskeyOnThisDevice).toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it('goes to Google in a browser without passkey support', () => {
    passkeys.passkeyUsedOnThisDevice.mockReturnValue(true)
    passkeys.passkeysSupported.mockReturnValue(false)
    renderHome()
    expect(screen.getAllByRole('link', { name: "Let's go!" })[0]).toHaveAttribute(
      'href',
      '/oauth2/authorization/google',
    )
  })
})
