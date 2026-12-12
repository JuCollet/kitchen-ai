import { useEffect, useRef, useState, type TouchEvent } from 'react'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  FlameIcon,
  MaximizeIcon,
  MinimizeIcon,
  PauseIcon,
  PlayIcon,
  ResetIcon,
  TimerIcon,
} from './icons'
import type { Messages } from './messages'
import { amount, stepSettings, type CookingRecipe } from './recipe'
import {
  addMinute,
  clock,
  isRunning,
  newTimer,
  overdueClock,
  overtime,
  pause,
  remaining,
  start,
  type Timer,
} from './timers'

type Props = {
  recipe: CookingRecipe
  t: Messages
  locale: string
  /** Null when the host cannot switch display mode. */
  fullscreen: boolean | null
  onToggleFullscreen: () => void
  /**
   * Asks the AI to rate the recipe with the person, as if they wrote it. Resolves to false when
   * the host did not take the message.
   */
  onRate: () => Promise<boolean>
  /** Injected by tests. */
  now?: () => number
}

/** The recipe one step at a time. Plain React state: nothing is saved, closing the view resets it. */
export function CookingView({
  recipe,
  t,
  locale,
  fullscreen,
  onToggleFullscreen,
  onRate,
  now = Date.now,
}: Props) {
  const steps = recipe.steps
  const [index, setIndex] = useState(0)
  const [finished, setFinished] = useState(false)
  const [rating, setRating] = useState<'idle' | 'sent' | 'unavailable'>('idle')
  const [checked, setChecked] = useState<ReadonlySet<number>>(new Set())
  // One timer per step that has a duration; a timer keeps running when the person moves on.
  const [timers, setTimers] = useState<ReadonlyMap<number, Timer>>(() => {
    const initial = new Map<number, Timer>()
    steps.forEach((step, i) => {
      if (step.durationMin) initial.set(i, newTimer(step.durationMin))
    })
    return initial
  })
  const [clockNow, setClockNow] = useState(now)

  const anyRunning = [...timers.values()].some((timer) => timer.endsAt != null)

  useEffect(() => {
    if (!anyRunning) return
    const tick = setInterval(() => setClockNow(now()), 250)
    return () => clearInterval(tick)
  }, [anyRunning, now])

  // A timer that reaches zero rings once.
  const [rung, setRung] = useState<ReadonlySet<number>>(new Set())
  useEffect(() => {
    timers.forEach((timer, i) => {
      if (timer.endsAt != null && remaining(timer, clockNow) === 0 && !rung.has(i)) {
        setRung((before) => new Set(before).add(i))
        beep()
      }
    })
  }, [timers, clockNow, rung])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (finished) return
      if (event.key === 'ArrowRight') next()
      if (event.key === 'ArrowLeft') previous()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  function update(i: number, change: (timer: Timer, at: number) => Timer) {
    const at = now()
    setClockNow(at)
    setTimers((before) => {
      const timer = before.get(i)
      if (!timer) return before
      return new Map(before).set(i, change(timer, at))
    })
    setRung((before) => {
      const after = new Set(before)
      after.delete(i)
      return after
    })
  }

  function next() {
    if (index < steps.length - 1) setIndex(index + 1)
    else setFinished(true)
  }

  function previous() {
    if (index > 0) setIndex(index - 1)
  }

  // Swipe on the step: left for the next one, right for the previous one. Only a clearly
  // horizontal movement counts, so scrolling the page up and down never changes step.
  const touchStart = useRef<{ x: number; y: number } | null>(null)

  function onTouchStart(event: TouchEvent) {
    const touch = event.touches[0]
    touchStart.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
  }

  function onTouchEnd(event: TouchEvent) {
    const from = touchStart.current
    touchStart.current = null
    if (!from || finished) return
    const touch = event.changedTouches[0]
    const dx = touch.clientX - from.x
    const dy = touch.clientY - from.y
    if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < 2 * Math.abs(dy)) return
    if (dx < 0) next()
    else previous()
  }

  function toggleIngredient(i: number) {
    setChecked((before) => {
      const after = new Set(before)
      if (after.has(i)) after.delete(i)
      else after.add(i)
      return after
    })
  }

  const step = steps[index]
  const settings = stepSettings(step)
  const timer = timers.get(index)
  const left = timer ? remaining(timer, clockNow) : 0
  const running = timer ? isRunning(timer, clockNow) : false
  const timeUp = timer != null && timer.endsAt != null && left === 0
  const overdue = timer ? overdueClock(overtime(timer, clockNow)) : ''
  const elsewhere = [...timers.entries()].filter(
    ([i, other]) => i !== index && other.endsAt != null,
  )

  const meta = [
    t.servings(recipe.servings),
    recipe.totalMinutes ? t.minutes(recipe.totalMinutes) : null,
    recipe.appliance,
  ].filter(Boolean)

  return (
    <div className="kc">
      <header className="kc-header">
        <div>
          <h1 className="kc-title">{recipe.title}</h1>
          <p className="kc-meta">{meta.join(' · ')}</p>
        </div>
        {fullscreen != null && (
          <button
            type="button"
            className="kc-icon"
            onClick={onToggleFullscreen}
            aria-label={fullscreen ? t.exitFullscreen : t.fullscreen}
            title={fullscreen ? t.exitFullscreen : t.fullscreen}
          >
            {fullscreen ? <MinimizeIcon /> : <MaximizeIcon />}
          </button>
        )}
      </header>

      <div className="kc-grid">
        <section
          className="kc-card kc-step"
          aria-live="polite"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {finished ? (
            <div className="kc-finished">
              <h2 className="kc-finished-title">{t.finishedTitle}</h2>
              <p className="kc-text">{t.finishedText(recipe.title)}</p>
              <p className="kc-rate-intro">{t.rateIntro}</p>
              <div className="kc-nav">
                <button type="button" className="kc-button" onClick={() => setFinished(false)}>
                  <ArrowLeftIcon />
                  {t.previous}
                </button>
                <button
                  type="button"
                  className="kc-button kc-primary"
                  onClick={() =>
                    void onRate().then((sent) => setRating(sent ? 'sent' : 'unavailable'))
                  }
                >
                  {t.rate}
                </button>
              </div>
              {rating !== 'idle' && (
                <p className="kc-rate-status" role="status">
                  {rating === 'sent' ? t.rateSent : t.rateUnavailable}
                </p>
              )}
            </div>
          ) : (
            <>
              <p className="kc-label">{t.stepOf(index + 1, steps.length)}</p>
              <div className="kc-progress">
                {steps.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    className={i <= index ? 'kc-segment kc-segment-on' : 'kc-segment'}
                    onClick={() => setIndex(i)}
                    aria-label={t.goToStep(i + 1)}
                    aria-current={i === index ? 'step' : undefined}
                  />
                ))}
              </div>
              <p className="kc-text">{step.text}</p>
              {settings && (
                <p className="kc-chip">
                  <FlameIcon />
                  {settings}
                </p>
              )}

              {timer && (
                <div className={timeUp ? 'kc-timer kc-timer-up' : 'kc-timer'}>
                  <div className="kc-clock-frame">
                    <span
                      className="kc-clock"
                      role="timer"
                      aria-label={timeUp ? `${t.timeUp} ${overdue}` : undefined}
                    >
                      {timeUp ? overdue : clock(left)}
                    </span>
                  </div>
                  <div className="kc-timer-actions">
                    <button
                      type="button"
                      className={running ? 'kc-button kc-pause' : 'kc-button kc-play'}
                      onClick={() => update(index, running ? pause : start)}
                      disabled={!running && left === 0}
                      aria-label={running ? t.pause : t.start}
                    >
                      {running ? <PauseIcon /> : <PlayIcon />}
                      {running ? t.pauseLabel : t.startLabel}
                    </button>
                    <button
                      type="button"
                      className="kc-button"
                      onClick={() => update(index, () => newTimer(step.durationMin ?? 0))}
                      aria-label={t.reset}
                    >
                      <ResetIcon />
                      {t.resetLabel}
                    </button>
                    <button
                      type="button"
                      className="kc-button"
                      onClick={() => update(index, addMinute)}
                    >
                      {t.plusMinute}
                    </button>
                  </div>
                </div>
              )}

              {elsewhere.length > 0 && (
                <div className="kc-others">
                  {elsewhere.map(([i, other]) => {
                    const otherLeft = remaining(other, clockNow)
                    const otherClock =
                      otherLeft === 0 ? overdueClock(overtime(other, clockNow)) : clock(otherLeft)
                    return (
                      <button
                        key={i}
                        type="button"
                        className={otherLeft === 0 ? 'kc-pill kc-pill-up' : 'kc-pill'}
                        onClick={() => setIndex(i)}
                      >
                        <TimerIcon />
                        {t.stepShort(i + 1)} · {otherClock}
                      </button>
                    )
                  })}
                </div>
              )}

              <div className="kc-nav">
                <button
                  type="button"
                  className="kc-button"
                  onClick={previous}
                  style={{ visibility: index > 0 ? 'visible' : 'hidden' }}
                >
                  <ArrowLeftIcon />
                  {t.previous}
                </button>
                <button type="button" className="kc-button kc-primary" onClick={next}>
                  {index === steps.length - 1 ? t.done : t.next}
                  {index === steps.length - 1 ? <CheckIcon /> : <ArrowRightIcon />}
                </button>
              </div>
            </>
          )}
        </section>

        {recipe.ingredients.length > 0 && (
          <section className="kc-card kc-ingredients">
            <h2 className="kc-subtitle">{t.ingredients}</h2>
            <p className="kc-meta">{t.forServings(recipe.servings)}</p>
            <ul>
              {recipe.ingredients.map((ingredient, i) => {
                const quantity = amount(ingredient, locale)
                return (
                  <li key={i}>
                    <label
                      className={
                        checked.has(i) ? 'kc-ingredient kc-ingredient-done' : 'kc-ingredient'
                      }
                    >
                      <input
                        type="checkbox"
                        checked={checked.has(i)}
                        onChange={() => toggleIngredient(i)}
                      />
                      <span>
                        {quantity && <strong>{quantity}</strong>} {ingredient.name}
                        {ingredient.note && <span className="kc-note">, {ingredient.note}</span>}
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}

/** Horizontal distance a finger must travel for a swipe to change step. */
const SWIPE_MIN_PX = 50

/** A short double beep. Silent when the browser does not allow sound in the frame. */
function beep() {
  try {
    const audio = new AudioContext()
    for (const offset of [0, 0.35]) {
      const tone = audio.createOscillator()
      const gain = audio.createGain()
      tone.frequency.value = 880
      gain.gain.setValueAtTime(0.25, audio.currentTime + offset)
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + offset + 0.3)
      tone.connect(gain).connect(audio.destination)
      tone.start(audio.currentTime + offset)
      tone.stop(audio.currentTime + offset + 0.3)
    }
    setTimeout(() => void audio.close(), 1000)
  } catch {
    // No Web Audio (tests, restrictive host): the screen still shows that the time is up.
  }
}
