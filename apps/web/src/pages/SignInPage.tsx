import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { GOOGLE_SIGN_IN, useSignIn } from '@/lib/useSignIn'
import { PageShell } from './PageShell'

/**
 * Sign-in when a page needs it (an AI's authorization request, the account page, an invitation,
 * a shopping list) or after a failed Google sign-in. One button, like "Get started" on the home
 * page: this browser's passkey when it has one, else Google (see useSignIn).
 */
export function SignInPage() {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const { withPasskey, start } = useSignIn()

  return (
    <PageShell>
      <p className="text-muted-foreground">{t('signIn.intro')}</p>
      {searchParams.has('error') && (
        <Alert variant="destructive">
          <AlertDescription>{t('signIn.failed')}</AlertDescription>
        </Alert>
      )}
      {withPasskey ? (
        <Button onClick={() => void start()}>{t('signIn.google')}</Button>
      ) : (
        // A full-page navigation: Spring Security redirects to Google, then back to /account.
        <Button asChild>
          <a href={GOOGLE_SIGN_IN}>{t('signIn.google')}</a>
        </Button>
      )}
    </PageShell>
  )
}
