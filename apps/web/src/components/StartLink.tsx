import { useTranslation } from 'react-i18next'
import { GOOGLE_SIGN_IN, useSignIn } from '@/lib/useSignIn'
import { cn } from '@/lib/utils'

/**
 * The home page's "Let's go!": a black pill, as in the Figma "Charte graphique". It signs in with
 * this browser's passkey when it has one, else goes to Google (see useSignIn).
 */
export function StartLink({ className }: { className?: string }) {
  const { t } = useTranslation()
  const { withPasskey, start } = useSignIn()
  const classes = cn(
    'inline-flex items-center justify-center rounded-full bg-ink px-9 py-4 font-ui text-lg font-semibold text-white transition-colors hover:bg-ink-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ink/30 focus-visible:ring-offset-2',
    className,
  )

  return withPasskey ? (
    <button type="button" className={classes} onClick={() => void start()}>
      {t('home.start')}
    </button>
  ) : (
    // A full-page navigation: Spring Security redirects to Google, then back to /account.
    <a href={GOOGLE_SIGN_IN} className={classes}>
      {t('home.start')}
    </a>
  )
}
