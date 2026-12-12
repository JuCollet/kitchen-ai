import { z } from 'zod'
import { ApiError, request } from './api'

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
 * privacy). So Kitchen remembers, in this browser, the id of the passkey added or used here: the
 * home page then signs in with it, and the account page offers to remove it. The credential id is
 * a random value chosen by the authenticator, nothing personal. Older versions stored "1" (a
 * passkey, id unknown). A passkey synced from another device is not detected: it is used once the
 * person signed in with Google here and added it from the account page.
 */
const PASSKEY_KEY = 'kitchen.passkeyOnThisDevice'

/** The passkey id remembered in this browser, `'1'` when its id is unknown, else null. */
function storedPasskey(): string | null {
  try {
    return localStorage.getItem(PASSKEY_KEY)
  } catch {
    return null
  }
}

export function passkeyUsedOnThisDevice(): boolean {
  return storedPasskey() != null
}

/** The id of this browser's passkey, when known. */
export function passkeyIdOnThisDevice(): string | null {
  const stored = storedPasskey()
  return stored && stored !== '1' ? stored : null
}

function rememberPasskeyOnThisDevice(credentialId?: string): void {
  try {
    // Keep a known id rather than replacing it with "unknown".
    if (credentialId || !passkeyUsedOnThisDevice()) {
      localStorage.setItem(PASSKEY_KEY, credentialId ?? '1')
    }
  } catch {
    // Storage unavailable: this browser signs in with Google.
  }
}

export function forgetPasskeyOnThisDevice(): void {
  try {
    localStorage.removeItem(PASSKEY_KEY)
  } catch {
    // Nothing remembered anyway.
  }
}

/**
 * Tells the phone or password manager that Kitchen no longer knows this passkey, so that it can
 * remove it (WebAuthn Signal API, in recent Chrome and Safari). Elsewhere the passkey stays in
 * the password manager, unused, until the person deletes it there.
 */
function signalPasskeyGone(credentialId: string): void {
  const signal = (
    PublicKeyCredential as unknown as {
      signalUnknownCredential?: (options: { rpId: string; credentialId: string }) => Promise<void>
    }
  ).signalUnknownCredential
  signal?.call(PublicKeyCredential, { rpId: window.location.hostname, credentialId }).catch(() => {
    // Best effort: the passkey is already gone from the account.
  })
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
    // The passkey already there signs in on this device: the home page uses it.
    if (outcome === 'exists') rememberPasskeyOnThisDevice()
    throw new PasskeyRegistrationError(outcome)
  }
  await request('POST', '/webauthn/register', anyJson, {
    publicKey: { credential: credential.toJSON(), label },
  })
  rememberPasskeyOnThisDevice(credential.id)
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
  let result: z.infer<typeof signInResultSchema>
  try {
    result = await request('POST', '/login/webauthn', signInResultSchema, credential.toJSON())
  } catch (error) {
    // Refused by Kitchen: the passkey was removed from the account (or from another browser).
    if (error instanceof ApiError && error.status === 401) {
      signalPasskeyGone(credential.id)
      forgetPasskeyOnThisDevice()
    }
    throw error
  }
  rememberPasskeyOnThisDevice(credential.id)
  return result.redirectUrl
}

const passkeyListSchema = z.array(z.object({ id: z.string(), label: z.string() }))

/** The passkeys of the signed-in account. */
export function listPasskeys() {
  return request('GET', '/api/me/passkeys', passkeyListSchema)
}

/**
 * Removes a passkey from the account, then asks the password manager to drop it too and forgets
 * it in this browser. Already gone from the account (404): forgotten all the same.
 */
export async function deletePasskey(credentialId: string): Promise<void> {
  try {
    await request('DELETE', `/api/me/passkeys/${encodeURIComponent(credentialId)}`, z.undefined())
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) throw error
  }
  signalPasskeyGone(credentialId)
  forgetPasskeyOnThisDevice()
}
