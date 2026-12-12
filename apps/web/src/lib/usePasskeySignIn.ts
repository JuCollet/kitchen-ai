import { useState } from 'react'
import { useNavigate } from 'react-router'
import { signInWithPasskey } from './passkeys'

/** Only follow redirects to this site's OAuth endpoints, never to another site. */
function isSameOriginServerPath(url: string): boolean {
  const target = new URL(url, window.location.origin)
  return target.origin === window.location.origin && target.pathname.startsWith('/oauth2/')
}

/**
 * Passkey sign-in, then on to where the person was going: an AI authorization request that needed
 * a sign-in (a server URL, full navigation), else the account page.
 */
export function usePasskeySignIn() {
  const navigate = useNavigate()
  const [failed, setFailed] = useState(false)

  async function signIn() {
    setFailed(false)
    try {
      const redirectUrl = await signInWithPasskey()
      if (redirectUrl && isSameOriginServerPath(redirectUrl)) window.location.assign(redirectUrl)
      else navigate('/account')
    } catch {
      setFailed(true)
    }
  }

  return { signIn, failed }
}
