import { useTranslation } from 'react-i18next'
import { GOOGLE_SIGN_IN, useSignIn } from '@/lib/useSignIn'
import { cn } from '@/lib/utils'

/**
 * The home page's big "Get started", at the top and the bottom: red outline, red on hover. It
 * signs in with this browser's passkey when it has one, else goes to Google (see useSignIn).
 */
export function StartLink({ className }: { className?: string }) {
  const { t } = useTranslation()
  const { withPasskey, start } = useSignIn()
  const classes = cn(
    'inline-flex items-center justify-center rounded-xl border-[3px] border-brand bg-white px-11 py-2 font-ui text-xl font-bold uppercase tracking-[0.1em] text-brand transition-colors hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/40',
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
