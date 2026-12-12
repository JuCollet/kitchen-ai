import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { SignInPage } from './SignInPage'

const passkeys = vi.hoisted(() => ({
  passkeysSupported: vi.fn(() => true),
  passkeyUsedOnThisDevice: vi.fn(() => false),
  forgetPasskeyOnThisDevice: vi.fn(),
  signInWithPasskey: vi.fn<() => Promise<string | undefined>>(),
}))
vi.mock('@/lib/passkeys', () => passkeys)

function renderSignIn() {
  return render(
    <MemoryRouter>
      <SignInPage />
    </MemoryRouter>,
  )
}

describe('SignInPage', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
  })
  afterEach(() => {
    vi.clearAllMocks()
    vi.unstubAllGlobals()
    passkeys.passkeyUsedOnThisDevice.mockReturnValue(false)
  })

  it('has one way in and no separate passkey link', () => {
    renderSignIn()
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/oauth2/authorization/google',
    )
    expect(screen.queryByText(/passkey/i, { selector: 'button' })).not.toBeInTheDocument()
  })

  it("uses this browser's passkey, and Google when it fails", async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    passkeys.passkeyUsedOnThisDevice.mockReturnValue(true)
    passkeys.signInWithPasskey.mockRejectedValue(new Error('cancelled'))
    renderSignIn()

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith('/oauth2/authorization/google'))
    expect(passkeys.forgetPasskeyOnThisDevice).toHaveBeenCalled()
  })
})
