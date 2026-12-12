import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  FileText,
  Image,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

/**
 * The conversations, in the order of a recipe's life. The person may attach something to their
 * message (a photo); the AI's reply may come with a file (the menu PDF) or show the shared
 * shopping list, as the real widget does in the AI's window.
 */
const SLIDES: { key: string; attachment?: LucideIcon; reply?: 'file' | 'list' }[] = [
  { key: 'photo', attachment: Image },
  { key: 'fridge' },
  { key: 'appliance' },
  { key: 'menus' },
  { key: 'pdf', reply: 'file' },
  { key: 'shopping', reply: 'list' },
  { key: 'share' },
]

/** The shopping list in the "shopping" conversation: the milk was just added. */
const LIST: { key: string; checked: boolean }[] = [
  { key: 'courgettes', checked: true },
  { key: 'feta', checked: false },
  { key: 'milk', checked: false },
]

/** Time each conversation stays on screen while the carousel plays by itself. */
const AUTOPLAY_MS = 6000

/**
 * Where each slide starts in the track, measured rather than computed from the track's width,
 * which is rounded: a computed position drifts by a pixel per slide and shows the slide before.
 */
function slideOffsets(track: HTMLElement) {
  const slides = Array.from(track.children) as HTMLElement[]
  return slides.map((slide) => slide.offsetLeft - slides[0].offsetLeft)
}

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/**
 * Short conversations with an AI connected to Kitchen, drawn in HTML so they are translated. A
 * horizontal scroll with snap points: swipe on a phone, arrows and dots elsewhere. It moves on by
 * itself until the person touches it, and never when they ask for reduced motion.
 */
export function ConversationCarousel() {
  const { t } = useTranslation()
  const track = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [stopped, setStopped] = useState(prefersReducedMotion)

  function goTo(index: number) {
    const element = track.current
    if (!element) return
    element.scrollTo?.({
      left: slideOffsets(element)[index],
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    })
  }

  function goToByHand(index: number) {
    setStopped(true)
    goTo((index + SLIDES.length) % SLIDES.length)
  }

  useEffect(() => {
    if (stopped || hovered) return
    const timer = setTimeout(() => goTo((active + 1) % SLIDES.length), AUTOPLAY_MS)
    return () => clearTimeout(timer)
  }, [active, stopped, hovered])

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t('about.demo.label')}
      className="mx-auto mt-12 w-full max-w-md rounded-3xl bg-white p-5 text-left shadow-sm sm:p-6"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setStopped(true)}
    >
      <p className="text-center font-ui text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
        {t('about.demo.label')}
      </p>

      <div
        ref={track}
        className="mt-5 flex snap-x snap-mandatory gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onScroll={(event) => {
          const { scrollLeft } = event.currentTarget
          const offsets = slideOffsets(event.currentTarget)
          const nearest = offsets.reduce(
            (best, offset, index) =>
              Math.abs(offset - scrollLeft) < Math.abs(offsets[best] - scrollLeft) ? index : best,
            0,
          )
          setActive(nearest)
        }}
        onPointerDown={() => setStopped(true)}
        onWheel={() => setStopped(true)}
      >
        {SLIDES.map(({ key, attachment: Attachment, reply }, index) => (
          <div
            key={key}
            role="group"
            aria-roledescription="slide"
            aria-label={t('about.demo.slide', { number: index + 1, total: SLIDES.length })}
            className="flex w-full shrink-0 snap-start flex-col gap-3"
          >
            <div className="max-w-[85%] self-end rounded-2xl rounded-br-sm bg-brand px-4 py-3 font-ui text-base text-white">
              {Attachment && (
                <span className="mb-2 flex items-center gap-2 rounded-lg bg-white/20 px-3 py-2 text-sm">
                  <Attachment aria-hidden className="size-4 shrink-0" />
                  {t(`about.demo.slides.${key}.attachment`)}
                </span>
              )}
              {t(`about.demo.slides.${key}.you`)}
            </div>
            <div className="flex max-w-[85%] items-start gap-2 self-start rounded-2xl rounded-bl-sm bg-cream px-4 py-3 font-ui text-base">
              <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" />
              <div className="flex min-w-0 flex-col gap-2">
                <span>{t(`about.demo.slides.${key}.ai`)}</span>
                {reply === 'file' && (
                  <span className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm">
                    <FileText aria-hidden className="size-4 shrink-0 text-brand" />
                    <span className="truncate">{t(`about.demo.slides.${key}.attachment`)}</span>
                  </span>
                )}
                {reply === 'list' && (
                  <ul className="rounded-lg bg-white px-3 py-1 text-sm">
                    {LIST.map((item) => (
                      <li key={item.key} className="flex items-center gap-2 py-1">
                        <span
                          className={cn(
                            'flex size-4 shrink-0 items-center justify-center rounded border',
                            item.checked ? 'border-brand bg-brand text-white' : 'border-input',
                          )}
                        >
                          {item.checked && <Check aria-hidden className="size-3" />}
                        </span>
                        <span className={cn(item.checked && 'text-muted-foreground line-through')}>
                          {t(`about.demo.slides.${key}.items.${item.key}`)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between">
        <button
          type="button"
          aria-label={t('about.demo.previous')}
          onClick={() => goToByHand(active - 1)}
          className="flex size-9 items-center justify-center rounded-full text-ink transition-colors hover:bg-cream focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/40"
        >
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        <div className="flex gap-1">
          {SLIDES.map(({ key }, index) => (
            <button
              key={key}
              type="button"
              aria-label={t('about.demo.goTo', { number: index + 1 })}
              aria-current={index === active}
              onClick={() => goToByHand(index)}
              className="flex size-6 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/40"
            >
              <span
                className={cn(
                  'block h-2 rounded-full transition-all',
                  index === active ? 'w-5 bg-brand' : 'w-2 bg-border',
                )}
              />
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-label={t('about.demo.next')}
          onClick={() => goToByHand(active + 1)}
          className="flex size-9 items-center justify-center rounded-full text-ink transition-colors hover:bg-cream focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/40"
        >
          <ChevronRight aria-hidden className="size-5" />
        </button>
      </div>
    </section>
  )
}
