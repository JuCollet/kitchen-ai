import {
  ArrowLeft,
  Bookmark,
  CalendarDays,
  Camera,
  CircleCheck,
  History,
  House,
  Image,
  Link2,
  ListChecks,
  NotebookPen,
  Repeat,
  Scissors,
  Share2,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import logo from '@/assets/logo-kitchen-ai.svg'
import worksWithIcons from '@/assets/works-with-icons.svg'
import { StartLink } from '@/components/StartLink'

/** Where people's recipes end up today, shown as small labelled icons. */
const SCATTERED: { key: string; icon: LucideIcon }[] = [
  { key: 'links', icon: Bookmark },
  { key: 'cards', icon: NotebookPen },
  { key: 'clippings', icon: Scissors },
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

const STEPS = ['account', 'connect', 'talk'] as const

function BackLink() {
  const { t } = useTranslation()

  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2 rounded-lg px-2 py-1 font-ui text-base font-semibold text-ink transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/40"
    >
      <ArrowLeft aria-hidden className="size-5" />
      {t('about.back')}
    </Link>
  )
}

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
 * A short conversation drawn in HTML (so it is translated): the person asks their AI to keep
 * grandma's recipe from a photo, the AI confirms. It shows the idea before any explanation.
 */
function ConversationDemo() {
  const { t } = useTranslation()

  return (
    <figure className="mx-auto mt-12 w-full max-w-md rounded-3xl bg-white p-5 text-left shadow-sm sm:p-6">
      <figcaption className="text-center font-ui text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
        {t('about.demo.label')}
      </figcaption>
      <div className="mt-5 flex flex-col gap-3">
        <div className="max-w-[85%] self-end rounded-2xl rounded-br-sm bg-brand px-4 py-3 font-ui text-base text-white">
          <span className="mb-2 flex items-center gap-2 rounded-lg bg-white/20 px-3 py-2 text-sm">
            <Image aria-hidden className="size-4 shrink-0" />
            {t('about.demo.photo')}
          </span>
          {t('about.demo.you')}
        </div>
        <div className="flex max-w-[85%] items-start gap-2 self-start rounded-2xl rounded-bl-sm bg-cream px-4 py-3 font-ui text-base">
          <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" />
          <span>{t('about.demo.ai')}</span>
        </div>
      </div>
    </figure>
  )
}

/**
 * "Learn more": what Kitchen is, for people who are not at ease with technology. The idea shown
 * first (a conversation), then plain words, concrete examples of what to say to one's AI, what
 * one needs, and the same way in as the home page, at the top and at the bottom.
 */
export function AboutPage() {
  const { t } = useTranslation()

  return (
    <div className="min-h-svh bg-cream text-ink">
      <header className="mx-auto grid max-w-3xl grid-cols-[1fr_auto_1fr] items-center px-4 pt-6">
        <div>
          <BackLink />
        </div>
        <Link
          to="/"
          className="rounded-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/40"
        >
          <img
            src={logo}
            alt="Kitchen AI"
            className="h-10 w-auto sm:h-12"
            width={150}
            height={48}
          />
        </Link>
      </header>

      <main className="mx-auto max-w-3xl px-6 pb-20">
        <div className="flex flex-col items-center pt-14 text-center">
          <h1 className="text-balance text-4xl leading-tight sm:text-5xl">{t('about.title')}</h1>
          <p className="mx-auto mt-6 max-w-2xl text-balance font-display text-xl leading-snug">
            {t('about.lead')}
          </p>
          <StartLink className="mt-10" />
          <div className="mt-6 flex items-center gap-3 font-ui text-xs font-semibold">
            <span>{t('about.free')}</span>
            <span aria-hidden>·</span>
            <span>{t('home.worksWith')}</span>
            <img src={worksWithIcons} alt="Claude, ChatGPT, Gemini" width={88} height={23} />
          </div>
          <ConversationDemo />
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

        <section className="mt-16 rounded-3xl border-[3px] border-brand bg-white p-8 sm:p-10">
          <h2 className="text-balance text-2xl text-brand sm:text-3xl">{t('about.idea.title')}</h2>
          <p className="mt-4 text-lg leading-relaxed">{t('about.idea.text')}</p>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            {t('about.idea.site')}
          </p>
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
        </Section>

        <section className="mt-16 flex flex-col gap-5 rounded-3xl bg-white p-8 sm:flex-row sm:p-10">
          <IconBadge icon={House} />
          <div>
            <h2 className="text-balance text-2xl sm:text-3xl">{t('about.household.title')}</h2>
            <p className="mt-4 text-lg leading-relaxed">{t('about.household.text')}</p>
          </div>
        </section>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {(
            [
              ['freedom', Repeat],
              ['private', ShieldCheck],
            ] as const
          ).map(([key, icon]) => (
            <section key={key} className="rounded-2xl bg-white p-6">
              <IconBadge icon={icon} />
              <h2 className="mt-4 text-balance text-xl">{t(`about.${key}.title`)}</h2>
              <p className="mt-3 text-base leading-relaxed">{t(`about.${key}.text`)}</p>
            </section>
          ))}
        </div>

        <Section title={t('about.steps.title')}>
          <p className="rounded-2xl border-2 border-brand/30 bg-white px-5 py-4 font-semibold">
            {t('about.steps.needs')}
          </p>
          <ol className="space-y-4 pt-2">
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
          <div className="mt-6">
            <BackLink />
          </div>
        </div>
      </main>

      <footer className="mx-auto max-w-3xl border-t border-border px-6 py-8">
        <p className="text-sm leading-relaxed text-muted-foreground">{t('about.steps.note')}</p>
      </footer>
    </div>
  )
}
