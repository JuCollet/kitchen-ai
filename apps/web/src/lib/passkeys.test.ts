import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PasskeyRegistrationError, passkeyUsedOnThisDevice, registerPasskey } from './passkeys'

vi.mock('./api', () => ({ request: vi.fn().mockResolvedValue({}) }))

function browserRefuses(name: string) {
  vi.stubGlobal('PublicKeyCredential', {
    parseCreationOptionsFromJSON: (options: unknown) => options,
  })
  vi.stubGlobal('navigator', {
    credentials: { create: vi.fn().mockRejectedValue(new DOMException('refused', name)) },
  })
}

async function outcomeOf(promise: Promise<void>) {
  try {
    await promise
    return 'added'
  } catch (error) {
    return error instanceof PasskeyRegistrationError ? error.outcome : 'other'
  }
}

describe('registerPasskey', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.unstubAllGlobals())

  it('reports a passkey the password manager already holds, and offers it on this device', async () => {
    browserRefuses('InvalidStateError')
    expect(await outcomeOf(registerPasskey('Kitchen'))).toBe('exists')
    expect(passkeyUsedOnThisDevice()).toBe(true)
  })

  it('reports a cancelled dialog without remembering a passkey', async () => {
    browserRefuses('NotAllowedError')
    expect(await outcomeOf(registerPasskey('Kitchen'))).toBe('cancelled')
    expect(passkeyUsedOnThisDevice()).toBe(false)
  })

  it('reports any other refusal as a failure', async () => {
    browserRefuses('SecurityError')
    expect(await outcomeOf(registerPasskey('Kitchen'))).toBe('failed')
  })
})
