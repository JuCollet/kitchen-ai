import { z } from 'zod'
import { request } from './api'

/**
 * Passkeys through the browser's WebAuthn API, talking to Spring Security's endpoints. The JSON
 * helpers (parse…FromJSON, toJSON) are part of the WebAuthn level 3 API.
 */
export function passkeysSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    'parseCreationOptionsFromJSON' in window.PublicKeyCredential &&
    'parseRequestOptionsFromJSON' in window.PublicKeyCredential
  )
}

const anyJson = z.unknown()

/**
 * A site cannot ask the browser whether a passkey exists for it (WebAuthn hides that, for
 * privacy). So Kitchen remembers, in this browser, that a passkey was added or used here, and only
 * then offers passkey sign-in on the home page. Only a flag: no identifier, nothing personal. A
 * passkey synced from another device is not detected: the /sign-in page always offers passkeys.
 */
const PASSKEY_HINT_KEY = 'kitchen.passkeyOnThisDevice'

export function passkeyUsedOnThisDevice(): boolean {
  try {
    return localStorage.getItem(PASSKEY_HINT_KEY) === '1'
  } catch {
    return false
  }
}

function rememberPasskeyOnThisDevice(): void {
  try {
    localStorage.setItem(PASSKEY_HINT_KEY, '1')
  } catch {
    // Storage unavailable: passkey sign-in stays on the /sign-in page only.
  }
}

/**
 * Why adding a passkey did not end with a new passkey:
 * - `exists`: the phone or password manager already holds a Kitchen passkey for this account,
 *   often synced from another device (Google Password Manager, iCloud Keychain). The server lists
 *   the account's passkeys so that it is not saved twice, and the browser refuses
 *   (`InvalidStateError`). That passkey already works for signing in.
 * - `cancelled`: the person closed the dialog, or it timed out (`NotAllowedError`).
 * - `failed`: anything else.
 */
export type PasskeyRegistrationOutcome = 'exists' | 'cancelled' | 'failed'

export class PasskeyRegistrationError extends Error {
  readonly outcome: PasskeyRegistrationOutcome

  constructor(outcome: PasskeyRegistrationOutcome) {
    super(`passkey_${outcome}`)
    this.outcome = outcome
  }
}

function registrationOutcome(error: unknown): PasskeyRegistrationOutcome {
  if (error instanceof DOMException && error.name === 'InvalidStateError') return 'exists'
  if (error instanceof DOMException && error.name === 'NotAllowedError') return 'cancelled'
  return 'failed'
}

/** Adds a passkey to the signed-in account. Throws a {@link PasskeyRegistrationError}. */
export async function registerPasskey(label: string): Promise<void> {
  const options = await request('POST', '/webauthn/register/options', anyJson)
  const publicKey = PublicKeyCredential.parseCreationOptionsFromJSON(
    options as PublicKeyCredentialCreationOptionsJSON,
  )
  let credential: PublicKeyCredential
  try {
    credential = (await navigator.credentials.create({ publicKey })) as PublicKeyCredential
  } catch (error) {
    const outcome = registrationOutcome(error)
    // The passkey already there signs in on this device: offer it on the home page.
    if (outcome === 'exists') rememberPasskeyOnThisDevice()
    throw new PasskeyRegistrationError(outcome)
  }
  await request('POST', '/webauthn/register', anyJson, {
    publicKey: { credential: credential.toJSON(), label },
  })
  rememberPasskeyOnThisDevice()
}

const signInResultSchema = z.object({ redirectUrl: z.string().optional() })

/**
 * Signs in with a passkey already registered on this device or in a password manager. Returns
 * where to go next: the AI authorization request that needed a sign-in, if any.
 */
export async function signInWithPasskey(): Promise<string | undefined> {
  const options = await request('POST', '/webauthn/authenticate/options', anyJson)
  const publicKey = PublicKeyCredential.parseRequestOptionsFromJSON(
    options as PublicKeyCredentialRequestOptionsJSON,
  )
  const credential = (await navigator.credentials.get({ publicKey })) as PublicKeyCredential
  const result = await request('POST', '/login/webauthn', signInResultSchema, credential.toJSON())
  rememberPasskeyOnThisDevice()
  return result.redirectUrl
}
