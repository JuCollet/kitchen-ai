// Step timers, as plain data: a running timer stores when it ends, so it stays exact while the
// person moves between steps or the widget re-renders, whatever the tick rate.

export type Timer = {
  /** Seconds left when paused; ignored while running. */
  remainingSec: number
  /** End time in ms since epoch while running, null when paused. */
  endsAt: number | null
}

export function newTimer(minutes: number): Timer {
  return { remainingSec: Math.round(minutes * 60), endsAt: null }
}

export function remaining(timer: Timer, now: number): number {
  if (timer.endsAt == null) return timer.remainingSec
  return Math.max(0, Math.ceil((timer.endsAt - now) / 1000))
}

/**
 * Seconds since a running timer reached zero: it keeps counting past the end, so a cook who
 * missed the beep sees how long ago it rang. Zero while time is left or when paused.
 */
export function overtime(timer: Timer, now: number): number {
  if (timer.endsAt == null || now < timer.endsAt) return 0
  return Math.floor((now - timer.endsAt) / 1000)
}

export function isRunning(timer: Timer, now: number): boolean {
  return timer.endsAt != null && remaining(timer, now) > 0
}

export function start(timer: Timer, now: number): Timer {
  if (timer.endsAt != null || timer.remainingSec <= 0) return timer
  return { remainingSec: timer.remainingSec, endsAt: now + timer.remainingSec * 1000 }
}

export function pause(timer: Timer, now: number): Timer {
  return { remainingSec: remaining(timer, now), endsAt: null }
}

export function addMinute(timer: Timer, now: number): Timer {
  if (timer.endsAt == null) return { remainingSec: timer.remainingSec + 60, endsAt: null }
  // A timer that already rang starts again from one minute.
  const base = Math.max(timer.endsAt, now)
  return { remainingSec: 0, endsAt: base + 60_000 }
}

/** Once the time is up, the time since it rang: "00:00" at the very end, then "+00:01". */
export function overdueClock(seconds: number): string {
  return seconds > 0 ? `+${clock(seconds)}` : clock(0)
}

/** "20:00", "1:05:00" past an hour. */
export function clock(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}
