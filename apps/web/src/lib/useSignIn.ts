import { useNavigate } from 'react-router'
import {
  forgetPasskeyOnThisDevice,
  passkeysSupported,
  passkeyUsedOnThisDevice,
  signInWithPasskey,
} from './passkeys'

/** Only follow redirects to this site's OAuth endpoints, never to another site. */
function isSameOriginServerPath(url: string): boolean {
  const target = new URL(url, window.location.origin)
  return target.origin === window.location.origin && target.pathname.startsWith('/oauth2/')
}

export const GOOGLE_SIGN_IN = '/oauth2/authorization/google'

/**
 * The one way in, on the home page and the sign-in page: this browser's passkey when it has one
 * (see passkeyUsedOnThisDevice), else Google sign-in (which also creates the account). A passkey
 * that fails (cancelled, removed from the account or the password manager) is forgotten in this
 * browser, and Google takes over. After a passkey sign-in: on to the AI authorization request that
 * needed it (a server URL, full navigation), else the account page.
 */
export function useSignIn() {
  const navigate = useNavigate()
  const withPasskey = passkeysSupported() && passkeyUsedOnThisDevice()

  async function start() {
    try {
      const redirectUrl = await signInWithPasskey()
      if (redirectUrl && isSameOriginServerPath(redirectUrl)) window.location.assign(redirectUrl)
      else navigate('/account')
    } catch {
      forgetPasskeyOnThisDevice()
      window.location.assign(GOOGLE_SIGN_IN)
    }
  }

  return { withPasskey, start }
}
