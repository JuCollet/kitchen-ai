import {
  Check,
  Globe,
  House,
  Minus,
  MessagesSquare,
  Newspaper,
  NotebookPen,
  Repeat,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { StartLink } from '@/components/StartLink'
import { ConversationCarousel } from '@/pages/ConversationCarousel'

/** Where recipes end up today. */
const PLACES: { key: string; icon: LucideIcon }[] = [
  { key: 'links', icon: Globe },
  { key: 'cards', icon: NotebookPen },
  { key: 'clippings', icon: Newspaper },
  { key: 'conversations', icon: MessagesSquare },
]

/** One more app against Mochi with your AI, point by point. */
const COMPARISON = ['features', 'updates', 'learn'] as const

/** More things to ask, beyond the carousel. */
const EXAMPLES = ['strawberries', 'translate', 'wine', 'glutenFree'] as const

/** What comes with Mochi, one card each. */
const PROMISES: { key: string; icon: LucideIcon }[] = [
  { key: 'household', icon: House },
  { key: 'freedom', icon: Repeat },
  { key: 'private', icon: ShieldCheck },
]

const STEPS = ['account', 'connect', 'talk'] as const

/**
 * What Mochi is, below the home page's first screen. Sober, as the account page: text in black
 * (or white), warm-white cards, and the brand yellow only as a touch (icon badges, step numbers).
 * First the conversations on the yellow second screen, then on white the problem, the idea, why not just your AI, more to ask, what
 * comes with Mochi, how to start, and the same way in as
 * the top of the page.
 */
export function MochiExplained({ screenRef }: { screenRef?: Ref<HTMLElement> }) {
  const { t } = useTranslation()

  return (
    <>
      {/* A whole screen, where scrolling settles: the title and the conversations face each
          other on wide screens, one above the other on phones. */}
      <section ref={screenRef} className="flex min-h-svh items-center bg-yellow px-6 py-20">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="text-center lg:text-left">
            <h2 className="text-balance text-3xl leading-tight sm:text-5xl">
              {t('home.demo.title')}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-pretty text-base leading-relaxed sm:text-xl lg:mx-0">
              {t('home.demo.lead')}
            </p>
          </div>
          <ConversationCarousel />
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-6 py-20 sm:py-28">
        <section className="mx-auto max-w-3xl">
          <h2 className="text-balance text-3xl leading-tight sm:text-4xl">
            {t('home.problem.title')}
          </h2>
          <p className="mt-5 text-lg leading-relaxed">{t('home.problem.text')}</p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {PLACES.map(({ key, icon: Icon }) => (
              <li
                key={key}
                className="flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm"
              >
                <Icon aria-hidden className="size-4 shrink-0" />
                {t(`home.problem.${key}`)}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-24">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-balance text-3xl leading-tight sm:text-4xl">
              {t('home.idea.title')}
            </h2>
            <p className="mt-5 text-lg leading-relaxed">{t('home.idea.text')}</p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <div className="rounded-3xl border border-border p-7">
              <h3 className="text-lg font-bold text-muted-foreground">
                {t('home.idea.app.title')}
              </h3>
              <ul className="mt-5 flex flex-col gap-4">
                {COMPARISON.map((key) => (
                  <li
                    key={key}
                    className="flex gap-3 text-base leading-relaxed text-muted-foreground"
                  >
                    <Minus aria-hidden className="mt-1 size-4 shrink-0" />
                    {t(`home.idea.app.${key}`)}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl bg-secondary p-7">
              <h3 className="text-lg font-bold">{t('home.idea.mochi.title')}</h3>
              <ul className="mt-5 flex flex-col gap-4">
                {COMPARISON.map((key) => (
                  <li key={key} className="flex gap-3 text-base leading-relaxed">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-yellow">
                      <Check aria-hidden className="size-3" />
                    </span>
                    {t(`home.idea.mochi.${key}`)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mx-auto mt-24 max-w-3xl">
          <h2 className="text-balance text-3xl leading-tight sm:text-4xl">
            {t('home.justAi.title')}
          </h2>
          <p className="mt-5 text-lg leading-relaxed">{t('home.justAi.text')}</p>
          <p className="mt-4 text-lg leading-relaxed">{t('home.justAi.answer')}</p>
        </section>

        <section className="mx-auto mt-24 max-w-3xl">
          <h2 className="text-balance text-2xl leading-tight sm:text-3xl">
            {t('home.more.title')}
          </h2>
          <ul className="mt-6 flex flex-col items-start gap-3">
            {EXAMPLES.map((key) => (
              <li
                key={key}
                className="rounded-2xl rounded-bl-sm bg-ink px-4 py-3 text-base text-white"
              >
                {t(`home.more.examples.${key}`)}
              </li>
            ))}
          </ul>
        </section>

        <ul className="mt-24 grid gap-4 md:grid-cols-3">
          {PROMISES.map(({ key, icon: Icon }) => (
            <li key={key} className="flex flex-col gap-4 rounded-3xl bg-secondary p-7">
              <span className="flex size-11 items-center justify-center rounded-full bg-yellow">
                <Icon aria-hidden className="size-5" />
              </span>
              <h3 className="text-lg leading-snug font-bold">{t(`home.${key}.title`)}</h3>
              <p className="text-base leading-relaxed text-muted-foreground">
                {t(`home.${key}.text`)}
              </p>
            </li>
          ))}
        </ul>

        <div className="mt-20 rounded-3xl bg-secondary p-8 sm:p-12">
          <h2 className="text-2xl leading-tight sm:text-3xl">{t('home.steps.title')}</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-3">
            {STEPS.map((key, index) => (
              <li key={key} className="flex flex-col gap-3">
                <span
                  aria-hidden
                  className="flex size-10 items-center justify-center rounded-full bg-yellow text-lg font-bold"
                >
                  {index + 1}
                </span>
                <span className="text-base leading-relaxed">{t(`home.steps.${key}`)}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-20 flex flex-col items-center text-center">
          <p className="max-w-xl text-balance text-2xl leading-snug font-semibold sm:text-3xl">
            {t('home.closing')}
          </p>
          <StartLink className="mt-8" />
        </div>
      </div>

      <footer className="mx-auto max-w-5xl border-t border-border px-6 py-8">
        <p className="text-sm leading-relaxed text-muted-foreground">{t('home.steps.note')}</p>
      </footer>
    </>
  )
}
