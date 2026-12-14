import {
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Image,
  Link,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

/**
 * The conversations: the person talks to Mochi in their AI ("Mochi, …"). They may attach
 * something (a photo, a link); the reply may come with a file (the menu PDF) or show the shared shopping
 * list, as the real widget does in the AI's window.
 */
const SLIDES: { key: string; attachment?: LucideIcon; reply?: 'file' | 'list' }[] = [
  { key: 'menus' },
  { key: 'shopping', reply: 'list' },
  { key: 'fridge' },
  { key: 'photo', attachment: Image },
  { key: 'import', attachment: Link },
  { key: 'adapt' },
  { key: 'appliance' },
  { key: 'pdf', reply: 'file' },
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
 * Short conversations with Mochi in an AI, drawn in HTML so they are translated. Black and white
 * only: the person's messages in ink, the replies on warm white. A horizontal scroll with snap
 * points: swipe on a phone, arrows and dots elsewhere. It moves on by itself until the person
 * touches it, and never when they ask for reduced motion.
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
      aria-label={t('home.demo.label')}
      className="mx-auto w-full max-w-xl min-w-0 rounded-3xl bg-white p-5 text-left sm:p-7"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setStopped(true)}
    >
      <div
        ref={track}
        className="flex snap-x snap-mandatory gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
            aria-label={t('home.demo.slide', { number: index + 1, total: SLIDES.length })}
            className="flex min-h-56 w-full shrink-0 snap-start flex-col justify-center gap-3"
          >
            <div className="max-w-[85%] self-end rounded-2xl rounded-br-sm bg-ink px-4 py-3 text-base text-white">
              {Attachment && (
                <span className="mb-2 flex items-center gap-2 rounded-lg bg-white/15 px-3 py-2 text-sm">
                  <Attachment aria-hidden className="size-4 shrink-0" />
                  {t(`home.demo.slides.${key}.attachment`)}
                </span>
              )}
              {t(`home.demo.slides.${key}.you`)}
            </div>
            <div className="flex max-w-[85%] flex-col gap-2 self-start rounded-2xl rounded-bl-sm bg-secondary px-4 py-3 text-base">
              <span>{t(`home.demo.slides.${key}.ai`)}</span>
              {reply === 'file' && (
                <span className="flex items-center gap-2 rounded-lg border border-border bg-white px-3 py-2 text-sm">
                  <FileText aria-hidden className="size-4 shrink-0" />
                  <span className="truncate">{t(`home.demo.slides.${key}.attachment`)}</span>
                </span>
              )}
              {reply === 'list' && (
                <ul className="rounded-lg border border-border bg-white px-3 py-1 text-sm">
                  {LIST.map((item) => (
                    <li key={item.key} className="flex items-center gap-2 py-1">
                      <span
                        className={cn(
                          'flex size-4 shrink-0 items-center justify-center rounded-full border',
                          item.checked ? 'border-ink bg-ink text-white' : 'border-ink/40',
                        )}
                      >
                        {item.checked && <Check aria-hidden className="size-3" />}
                      </span>
                      <span className={cn(item.checked && 'text-muted-foreground line-through')}>
                        {t(`home.demo.slides.${key}.items.${item.key}`)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between">
        <button
          type="button"
          aria-label={t('home.demo.previous')}
          onClick={() => goToByHand(active - 1)}
          className="flex size-9 items-center justify-center rounded-full transition-colors hover:bg-secondary focus-visible:ring-4 focus-visible:ring-ink/20 focus-visible:outline-none"
        >
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        <div className="flex gap-1">
          {SLIDES.map(({ key }, index) => (
            <button
              key={key}
              type="button"
              aria-label={t('home.demo.goTo', { number: index + 1 })}
              aria-current={index === active}
              onClick={() => goToByHand(index)}
              className="flex size-6 items-center justify-center rounded-full focus-visible:ring-4 focus-visible:ring-ink/20 focus-visible:outline-none"
            >
              <span
                className={cn(
                  'block h-2 rounded-full transition-all',
                  index === active ? 'w-5 bg-ink' : 'w-2 bg-border',
                )}
              />
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-label={t('home.demo.next')}
          onClick={() => goToByHand(active + 1)}
          className="flex size-9 items-center justify-center rounded-full transition-colors hover:bg-secondary focus-visible:ring-4 focus-visible:ring-ink/20 focus-visible:outline-none"
        >
          <ChevronRight aria-hidden className="size-5" />
        </button>
      </div>
    </section>
  )
}
