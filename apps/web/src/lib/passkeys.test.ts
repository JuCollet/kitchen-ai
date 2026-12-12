import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from './api'
import {
  deletePasskey,
  passkeyIdOnThisDevice,
  PasskeyRegistrationError,
  passkeyUsedOnThisDevice,
  registerPasskey,
  signInWithPasskey,
} from './passkeys'

const api = vi.hoisted(() => ({ request: vi.fn() }))
vi.mock('./api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./api')>()),
  request: api.request,
}))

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
  beforeEach(() => {
    localStorage.clear()
    api.request.mockReset().mockResolvedValue({})
  })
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

  it('remembers the id of the passkey added here', async () => {
    browserCreates('cred-1')
    await registerPasskey('Kitchen')
    expect(passkeyIdOnThisDevice()).toBe('cred-1')
  })
})

describe('signInWithPasskey', () => {
  beforeEach(() => {
    localStorage.clear()
    api.request.mockReset().mockResolvedValue({})
  })
  afterEach(() => vi.unstubAllGlobals())

  it('remembers the passkey used, and forgets it when Kitchen refuses it', async () => {
    browserGets('cred-1')
    await signInWithPasskey()
    expect(passkeyIdOnThisDevice()).toBe('cred-1')

    api.request.mockImplementation((_method: string, path: string) =>
      path === '/login/webauthn' ? Promise.reject(new ApiError(401)) : Promise.resolve({}),
    )
    await expect(signInWithPasskey()).rejects.toBeInstanceOf(ApiError)
    expect(passkeyUsedOnThisDevice()).toBe(false)
  })
})

describe('deletePasskey', () => {
  beforeEach(() => {
    localStorage.clear()
    api.request.mockReset()
  })

  it('forgets the passkey, also when the account no longer has it', async () => {
    vi.stubGlobal('PublicKeyCredential', {})
    localStorage.setItem('kitchen.passkeyOnThisDevice', 'cred-1')
    api.request.mockRejectedValue(new ApiError(404))
    await deletePasskey('cred-1')
    expect(passkeyUsedOnThisDevice()).toBe(false)
    vi.unstubAllGlobals()
  })
})

function browserCreates(id: string) {
  vi.stubGlobal('PublicKeyCredential', {
    parseCreationOptionsFromJSON: (options: unknown) => options,
  })
  vi.stubGlobal('navigator', {
    credentials: { create: vi.fn().mockResolvedValue({ id, toJSON: () => ({ id }) }) },
  })
}

function browserGets(id: string) {
  vi.stubGlobal('PublicKeyCredential', {
    parseRequestOptionsFromJSON: (options: unknown) => options,
  })
  vi.stubGlobal('navigator', {
    credentials: { get: vi.fn().mockResolvedValue({ id, toJSON: () => ({ id }) }) },
  })
}
