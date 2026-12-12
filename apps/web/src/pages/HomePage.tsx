import { useTranslation } from 'react-i18next'
import logo from '@/assets/logo-kitchen-ai.svg'
import worksWithIcons from '@/assets/works-with-icons.svg'
import { GOOGLE_SIGN_IN, useSignIn } from '@/lib/useSignIn'

const startClassName =
  'mt-10 inline-flex items-center justify-center rounded-xl border-[3px] border-brand bg-white px-11 py-2 font-ui text-xl font-bold uppercase tracking-[0.1em] text-brand transition-colors hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/40'

/**
 * The landing page: the logo, what Kitchen does, one way in: "Get started" (see useSignIn). The
 * "works with" label is translated text; the icons next to it are an image (Claude, ChatGPT, Muse).
 */
export function HomePage() {
  const { t } = useTranslation()
  const { withPasskey, start } = useSignIn()

  return (
    <main className="flex min-h-svh flex-col items-center bg-cream px-8 py-12 text-center text-ink">
      <div className="flex flex-1 flex-col items-center justify-center">
        <h1 className="w-full max-w-[38rem]">
          <img src={logo} alt="Kitchen AI" className="h-auto w-full" width={619} height={198} />
        </h1>
        <p className="mt-10 max-w-[37rem] text-balance font-display text-lg leading-snug sm:text-xl">
          {t('home.tagline')}
        </p>
        {withPasskey ? (
          <button type="button" className={startClassName} onClick={() => void start()}>
            {t('home.start')}
          </button>
        ) : (
          // A full-page navigation: Spring Security redirects to Google, then back to /account.
          <a href={GOOGLE_SIGN_IN} className={startClassName}>
            {t('home.start')}
          </a>
        )}
        <div className="mt-8 flex items-center gap-3 font-ui text-xs font-semibold">
          <span>{t('home.worksWith')}</span>
          <img src={worksWithIcons} alt="Claude, ChatGPT, Muse" width={92} height={23} />
        </div>
      </div>
    </main>
  )
}
