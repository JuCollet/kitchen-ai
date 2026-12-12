import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { passkeysSupported } from '@/lib/passkeys'
import { usePasskeySignIn } from '@/lib/usePasskeySignIn'
import { PageShell } from './PageShell'

/**
 * Sign-in when a page needs it (an AI's authorization request, the account page, an invitation,
 * a shopping list) or after a failed Google sign-in. The home page goes straight to Google.
 */
export function SignInPage() {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const passkey = usePasskeySignIn()

  return (
    <PageShell
      footer={
        passkeysSupported() && (
          <Button variant="link" onClick={() => void passkey.signIn()}>
            {t('signIn.passkey')}
          </Button>
        )
      }
    >
      <p className="text-muted-foreground">{t('signIn.intro')}</p>
      {searchParams.has('error') && (
        <Alert variant="destructive">
          <AlertDescription>{t('signIn.failed')}</AlertDescription>
        </Alert>
      )}
      {/* A full-page navigation: Spring Security redirects to Google, then back to /account. */}
      <Button asChild>
        <a href="/oauth2/authorization/google">{t('signIn.google')}</a>
      </Button>
      {passkey.failed && (
        <Alert variant="destructive">
          <AlertDescription>{t('signIn.passkeyFailed')}</AlertDescription>
        </Alert>
      )}
    </PageShell>
  )
}
