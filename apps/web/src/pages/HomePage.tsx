import { ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import logo from '@/assets/logo-kitchen-ai.svg'
import worksWithIcons from '@/assets/works-with-icons.svg'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { StartLink } from '@/components/StartLink'
import { KitchenExplained } from '@/pages/KitchenExplained'

const EXPLAINED_ID = 'kitchen-explained'

/**
 * The landing page. The first screen: the language choice, the logo, what Kitchen does, one way
 * in ("Get started", see StartLink), and a hint to scroll. Below it, what Kitchen is, at length.
 * The "works with" label is translated text; the icons next to it are an image (Claude, ChatGPT,
 * Muse).
 */
export function HomePage() {
  const { t } = useTranslation()

  return (
    <main className="bg-cream text-ink">
      <div className="relative flex min-h-svh flex-col items-center px-8 text-center">
        <LanguageSwitcher className="absolute top-4 right-4" />
        <div className="flex w-full flex-1 flex-col items-center justify-center py-12">
          <h1 className="w-full max-w-[38rem]">
            <img src={logo} alt="Kitchen AI" className="h-auto w-full" width={619} height={198} />
          </h1>
          <p className="mt-10 max-w-[37rem] text-balance font-display text-lg leading-snug sm:text-xl">
            {t('home.tagline')}
          </p>
          <StartLink className="mt-10" />
          <div className="mt-8 flex items-center gap-3 font-ui text-xs font-semibold">
            <span>{t('home.worksWith')}</span>
            <img src={worksWithIcons} alt="Claude, ChatGPT, Muse" width={92} height={23} />
          </div>
        </div>
        <a
          href={`#${EXPLAINED_ID}`}
          className="mb-6 flex flex-col items-center gap-1 rounded-lg px-3 py-2 font-ui text-sm font-semibold text-muted-foreground transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/40"
        >
          {t('home.scrollMore')}
          <ChevronDown aria-hidden className="size-5 motion-safe:animate-bounce" />
        </a>
      </div>
      <KitchenExplained id={EXPLAINED_ID} />
    </main>
  )
}
