import {
  Bookmark,
  CalendarDays,
  Camera,
  Check,
  History,
  House,
  Image,
  Link2,
  ListChecks,
  MessageCircleQuestion,
  MessagesSquare,
  NotebookPen,
  Repeat,
  Scissors,
  Share2,
  ShieldCheck,
  X,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { StartLink } from '@/components/StartLink'
import { ConversationCarousel } from '@/pages/ConversationCarousel'

/** Where people's recipes end up today, shown as small labelled icons. */
const SCATTERED: { key: string; icon: LucideIcon }[] = [
  { key: 'links', icon: Bookmark },
  { key: 'cards', icon: NotebookPen },
  { key: 'clippings', icon: Scissors },
  { key: 'conversations', icon: MessagesSquare },
]

/**
 * Examples of what to say to one's AI, in the order of a recipe's life. Some come with what the
 * person would attach to the message (a link, a photo).
 */
const USES: { key: string; icon: LucideIcon; attachment?: LucideIcon }[] = [
  { key: 'import', icon: Link2, attachment: Link2 },
  { key: 'photo', icon: Camera, attachment: Image },
  { key: 'adapt', icon: History },
  { key: 'menus', icon: CalendarDays },
  { key: 'shopping', icon: ListChecks },
  { key: 'share', icon: Share2 },
]

/** The same three points, for a recipe app and for Kitchen: what you can do, updates, learning. */
const COMPARISON = ['features', 'updates', 'learn'] as const

/** Requests no recipe app plans for, to show that Kitchen's limits are the AI's. */
const UNPLANNED = ['strawberries', 'translate', 'wine', 'glutenFree'] as const

const STEPS = ['account', 'connect', 'talk'] as const

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-16">
      <h2 className="text-balance text-2xl sm:text-3xl">{title}</h2>
      <div className="mt-4 space-y-4 text-lg leading-relaxed">{children}</div>
    </section>
  )
}

function IconBadge({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
      <Icon aria-hidden className="size-5" />
    </span>
  )
}

/** What the person attaches to a message: a link or a photo, as a chat app shows it. */
function Attachment({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <span className="mt-2 flex items-center gap-2 rounded-lg bg-white/80 px-3 py-2 font-ui text-sm text-muted-foreground">
      <Icon aria-hidden className="size-4 shrink-0" />
      <span className="truncate">{label}</span>
    </span>
  )
}

/**
 * The idea: Kitchen is a memory for the AI, not one more app, so its limits are the AI's. A short
 * text, then a light comparison with a recipe app (greyed crosses, red ticks).
 */
function Idea() {
  const { t } = useTranslation()

  return (
    <section className="mt-16 rounded-3xl bg-white p-8 sm:p-10">
      <h2 className="text-balance text-2xl text-brand sm:text-3xl">{t('about.idea.title')}</h2>
      <p className="mt-4 text-lg leading-relaxed">{t('about.idea.text')}</p>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <div>
          <h3 className="font-ui text-base font-bold text-muted-foreground">
            {t('about.idea.app.title')}
          </h3>
          <ul className="mt-3 space-y-3">
            {COMPARISON.map((key) => (
              <li
                key={key}
                className="flex items-start gap-3 text-base leading-snug text-muted-foreground"
              >
                <X aria-hidden className="mt-0.5 size-5 shrink-0" />
                {t(`about.idea.app.${key}`)}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-ui text-base font-bold text-brand">
            {t('about.idea.kitchen.title')}
          </h3>
          <ul className="mt-3 space-y-3">
            {COMPARISON.map((key) => (
              <li key={key} className="flex items-start gap-3 text-base leading-snug">
                <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" />
                {t(`about.idea.kitchen.${key}`)}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

/**
 * What Kitchen is, below the home page's first screen, for people who are not at ease with
 * technology. The idea shown first (conversations), then plain words: Kitchen as a memory for
 * one's AI, with no limits of its own and more than the AI alone, concrete examples of what to
 * say to it, and the same way in as the top of the page.
 */
export function KitchenExplained({ id }: { id: string }) {
  const { t } = useTranslation()

  return (
    <div id={id} className="bg-cream text-ink">
      <div className="mx-auto max-w-3xl px-6 pt-16 pb-20">
        <div className="flex flex-col items-center text-center">
          <h2 className="text-balance text-4xl leading-tight sm:text-5xl">{t('about.title')}</h2>
          <p className="mx-auto mt-6 max-w-2xl text-balance font-display text-xl leading-snug">
            {t('about.lead')}
          </p>
          <ConversationCarousel />
        </div>

        <Section title={t('about.problem.title')}>
          <p>{t('about.problem.text')}</p>
          <ul className="flex flex-wrap gap-3 pt-2">
            {SCATTERED.map(({ key, icon }) => (
              <li
                key={key}
                className="flex items-center gap-3 rounded-full bg-white py-1.5 pr-5 pl-1.5 font-ui text-base font-semibold"
              >
                <IconBadge icon={icon} />
                {t(`about.problem.${key}`)}
              </li>
            ))}
          </ul>
        </Section>

        <Idea />

        <section className="mt-4 flex flex-col gap-3 rounded-2xl bg-white p-6">
          <div className="flex items-center gap-3">
            <IconBadge icon={MessageCircleQuestion} />
            <h2 className="text-balance text-xl leading-snug">{t('about.justAi.title')}</h2>
          </div>
          <p className="text-base leading-relaxed">{t('about.justAi.text')}</p>
          <p className="text-base leading-relaxed">{t('about.justAi.answer')}</p>
        </section>

        <Section title={t('about.uses.title')}>
          <p>{t('about.uses.intro')}</p>
          <ul className="grid gap-4 pt-2 sm:grid-cols-2">
            {USES.map(({ key, icon, attachment }) => (
              <li key={key} className="flex flex-col gap-4 rounded-2xl bg-white p-6">
                <div className="flex items-center gap-3">
                  <IconBadge icon={icon} />
                  <h3 className="font-ui text-lg font-bold leading-snug">
                    {t(`about.uses.${key}.title`)}
                  </h3>
                </div>
                <p className="flex min-w-0 max-w-full flex-col self-start rounded-2xl rounded-bl-sm bg-cream px-4 py-3 font-display text-base leading-snug">
                  {t(`about.uses.${key}.say`)}
                  {attachment && (
                    <Attachment icon={attachment} label={t(`about.uses.${key}.attachment`)} />
                  )}
                </p>
                <p className="text-base leading-relaxed text-muted-foreground">
                  {t(`about.uses.${key}.text`)}
                </p>
              </li>
            ))}
          </ul>
          <p className="pt-4 font-ui text-base font-semibold">{t('about.uses.more')}</p>
          <ul className="flex flex-wrap gap-3">
            {UNPLANNED.map((key) => (
              <li
                key={key}
                className="rounded-2xl rounded-bl-sm bg-white px-4 py-3 font-display text-base leading-snug"
              >
                {t(`about.uses.examples.${key}`)}
              </li>
            ))}
          </ul>
        </Section>

        <div className="mt-16 grid gap-4 sm:grid-cols-2">
          {(
            [
              ['household', House],
              ['freedom', Repeat],
              ['private', ShieldCheck],
            ] as const
          ).map(([key, icon]) => (
            <section
              key={key}
              className="flex flex-col gap-3 rounded-2xl bg-white p-6 first:sm:col-span-2"
            >
              <div className="flex items-center gap-3">
                <IconBadge icon={icon} />
                <h2 className="text-balance text-xl leading-snug">{t(`about.${key}.title`)}</h2>
              </div>
              <p className="text-base leading-relaxed">{t(`about.${key}.text`)}</p>
            </section>
          ))}
        </div>

        <Section title={t('about.steps.title')}>
          <ol className="space-y-4">
            {STEPS.map((key, index) => (
              <li key={key} className="flex items-start gap-4">
                <span
                  aria-hidden
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand font-ui text-lg font-bold text-white"
                >
                  {index + 1}
                </span>
                <span className="pt-1">{t(`about.steps.${key}`)}</span>
              </li>
            ))}
          </ol>
        </Section>

        <div className="mt-20 flex flex-col items-center text-center">
          <p className="max-w-xl text-balance font-display text-xl leading-snug sm:text-2xl">
            {t('about.closing')}
          </p>
          <StartLink className="mt-10" />
        </div>
      </div>

      <footer className="mx-auto max-w-3xl border-t border-border px-6 py-8">
        <p className="text-sm leading-relaxed text-muted-foreground">{t('about.steps.note')}</p>
      </footer>
    </div>
  )
}
