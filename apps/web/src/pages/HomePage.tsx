import { Trans, useTranslation } from 'react-i18next'
import logo from '@/assets/logo-mochi.svg'
import mochiAvif from '@/assets/mochi-hero.avif'
import mochiPng from '@/assets/mochi-hero.png'
import worksWithIcons from '@/assets/works-with-icons.svg'
import { HeroSplash } from '@/components/HeroSplash'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { StartLink } from '@/components/StartLink'
import { MochiExplained } from '@/pages/MochiExplained'
import { useSettleOnSecondScreen } from '@/pages/useSettleOnSecondScreen'

/**
 * The landing page (Figma "Mochi", frame "Final"). The first screen: the logo and the language
 * choice, who Mochi is, one way in ("Let's go!", see StartLink), then Mochi in its pocket, rising
 * from a yellow wave. The wave flows into the yellow second screen, where Mochi is explained
 * (MochiExplained): example conversations, then on white why Mochi, how to start, and the same
 * way in. Scrolling settles on the first and the second screen (useSettleOnSecondScreen).
 *
 * Mochi's image carries its own yellow (the pocket): it must stay the theme's `yellow`, or the
 * image's edges show on the page.
 */
export function HomePage() {
  const { t } = useTranslation()
  const second = useSettleOnSecondScreen()

  return (
    <main className="text-ink">
      <section className="flex min-h-svh flex-col">
        <header className="flex items-center justify-between gap-4 px-6 pt-6 sm:px-12 sm:pt-10">
          <img src={logo} alt="Mochi" className="h-6 w-auto sm:h-8" width={320} height={83} />
          <LanguageSwitcher />
        </header>

        {/* The text takes the room between the header and Mochi, centred in it: on a tall phone
            there is no gap left between the text and Mochi. */}
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-10 text-center sm:py-12">
          <h1 className="max-w-4xl text-balance text-[2rem] leading-tight font-semibold tracking-tight sm:text-5xl">
            <Trans
              i18nKey="home.title"
              components={{ name: <strong className="font-extrabold" /> }}
            />
          </h1>
          <p className="mt-5 max-w-3xl text-pretty text-base leading-relaxed sm:text-xl">
            {t('home.subtitle')}
          </p>
          <StartLink className="mt-8" />
          <div className="mt-5 flex items-center gap-3 text-sm text-muted-foreground">
            <span>{t('home.worksWith')}</span>
            <img src={worksWithIcons} alt="Claude, ChatGPT, Muse" width={92} height={23} />
          </div>
        </div>

        {/* Mochi stands at the bottom of the first screen, its pocket in the wave. Mochi grows
            with the width, but only takes the height the header and the text leave (28rem):
            on a low screen (a PC with display scaling, a laptop), a smaller Mochi rather than
            one cut below its mouth. The wave is never distorted (see HeroSplash): it is at least
            as tall as Mochi needs, and up to a 1920 px wide page as tall as it takes for its
            drawing to reach the page's edges (3944 × 1430), rising higher on wide screens; only
            wider pages see its flat ends. It passes under the text if they meet. It overlaps the
            second screen a little: edge to edge, browsers can leave a hairline of white between
            them. */}
        <div className="relative flex justify-center [--mochi-width:max(12rem,min(clamp(16rem,38vw,34rem),(100svh-28rem)*1100/1030))]">
          <HeroSplash className="absolute inset-x-0 -bottom-1 [--wave-height:max(var(--mochi-width)*0.96,min(100vw,1920px)*1430/3944)]" />
          <picture className="relative w-(--mochi-width) -translate-y-[6%]">
            <source srcSet={mochiAvif} type="image/avif" />
            {/* The page's largest picture (LCP): fetched first, and preloaded by index.html. */}
            <img
              src={mochiPng}
              alt={t('home.mascotAlt')}
              fetchPriority="high"
              className="h-auto w-full"
              width={1100}
              height={1030}
            />
          </picture>
        </div>
      </section>

      <MochiExplained screenRef={second} />
    </main>
  )
}
