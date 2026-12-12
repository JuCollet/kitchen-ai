import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { PasskeyCard } from './AccountPage'

const passkeys = vi.hoisted(() => ({
  passkeysSupported: vi.fn(() => true),
  passkeyIdOnThisDevice: vi.fn<() => string | null>(() => null),
  listPasskeys: vi.fn(),
  deletePasskey: vi.fn(),
  forgetPasskeyOnThisDevice: vi.fn(),
  registerPasskey: vi.fn(),
  PasskeyRegistrationError: class extends Error {},
}))
vi.mock('@/lib/passkeys', () => passkeys)

function renderCard() {
  return render(
    <MemoryRouter>
      <PasskeyCard />
    </MemoryRouter>,
  )
}

describe('PasskeyCard', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
  })
  afterEach(() => {
    vi.clearAllMocks()
    passkeys.passkeyIdOnThisDevice.mockReturnValue(null)
  })

  it('offers to add a passkey in a browser that has none', async () => {
    renderCard()
    expect(await screen.findByRole('button', { name: 'Add a passkey' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete the passkey' })).not.toBeInTheDocument()
  })

  it("only offers to delete this browser's passkey, then offers to add one again", async () => {
    passkeys.passkeyIdOnThisDevice.mockReturnValue('cred-1')
    passkeys.listPasskeys.mockResolvedValue([{ id: 'cred-1', label: 'Kitchen' }])
    passkeys.deletePasskey.mockResolvedValue(undefined)
    renderCard()

    fireEvent.click(await screen.findByRole('button', { name: 'Delete the passkey' }))

    expect(passkeys.deletePasskey).toHaveBeenCalledWith('cred-1')
    expect(await screen.findByRole('button', { name: 'Add a passkey' })).toBeInTheDocument()
    expect(screen.getByText('Passkey deleted from your account.')).toBeInTheDocument()
  })

  it('forgets a passkey the account no longer has', async () => {
    passkeys.passkeyIdOnThisDevice.mockReturnValue('cred-gone')
    passkeys.listPasskeys.mockResolvedValue([])
    renderCard()

    expect(await screen.findByRole('button', { name: 'Add a passkey' })).toBeInTheDocument()
    expect(passkeys.forgetPasskeyOnThisDevice).toHaveBeenCalled()
  })
})
