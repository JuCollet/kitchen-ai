import {
  BookOpen,
  BrainCircuit,
  House,
  MessageCircle,
  Repeat,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { StartLink } from '@/components/StartLink'
import { ConversationCarousel } from '@/pages/ConversationCarousel'

/** Why Mochi, one card each. */
const REASONS: { key: string; icon: LucideIcon }[] = [
  { key: 'scattered', icon: BookOpen },
  { key: 'memory', icon: BrainCircuit },
  { key: 'nothingToLearn', icon: MessageCircle },
  { key: 'household', icon: House },
  { key: 'freedom', icon: Repeat },
  { key: 'private', icon: ShieldCheck },
] as const

const STEPS = ['account', 'connect', 'talk'] as const

/**
 * What Mochi is, below the home page's first screen. Sober, as the account page: text in black
 * (or white), warm-white cards, and the brand yellow only as a touch (icon badges, step numbers).
 * First the conversations on the yellow second screen, then why Mochi, how to start, and the same way in as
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

      <section className="mx-auto max-w-5xl px-6 py-20 sm:py-28">
        <h2 className="text-center text-3xl leading-tight sm:text-4xl">{t('home.why.title')}</h2>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {REASONS.map(({ key, icon: Icon }) => (
            <li key={key} className="flex flex-col gap-4 rounded-3xl bg-secondary p-7">
              <span className="flex size-11 items-center justify-center rounded-full bg-yellow">
                <Icon aria-hidden className="size-5" />
              </span>
              <h3 className="text-lg leading-snug font-bold">{t(`home.why.${key}.title`)}</h3>
              <p className="text-base leading-relaxed text-muted-foreground">
                {t(`home.why.${key}.text`)}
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
      </section>

      <footer className="mx-auto max-w-5xl border-t border-border px-6 py-8">
        <p className="text-sm leading-relaxed text-muted-foreground">{t('home.steps.note')}</p>
      </footer>
    </>
  )
}
