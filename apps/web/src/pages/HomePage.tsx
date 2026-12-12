import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import logo from '@/assets/logo-kitchen-ai.svg'
import worksWithIcons from '@/assets/works-with-icons.svg'
import { StartLink } from '@/components/StartLink'

/**
 * The landing page: the logo, what Kitchen does, a link to the longer explanation, one way in.
 * The "works with" label is translated text; the icons next to it are an image (Claude, ChatGPT,
 * Gemini).
 */
export function HomePage() {
  const { t } = useTranslation()

  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-cream px-8 py-12 text-center text-ink">
      <h1 className="w-full max-w-[38rem]">
        <img src={logo} alt="Kitchen AI" className="h-auto w-full" width={619} height={198} />
      </h1>
      <p className="mt-10 max-w-[37rem] text-balance font-display text-lg leading-snug sm:text-xl">
        {t('home.tagline')}
      </p>
      <Link
        to="/about"
        className="mt-5 rounded font-ui text-base font-semibold text-brand underline decoration-2 underline-offset-4 hover:decoration-[3px] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/40"
      >
        {t('home.learnMore')}
      </Link>
      <StartLink className="mt-10" />
      <div className="mt-8 flex items-center gap-3 font-ui text-xs font-semibold">
        <span>{t('home.worksWith')}</span>
        <img src={worksWithIcons} alt="Claude, ChatGPT, Gemini" width={88} height={23} />
      </div>
    </main>
  )
}
