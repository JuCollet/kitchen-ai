import { describe, expect, it } from 'vitest'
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
} from './timers'

describe('timers', () => {
  it('counts down from the end time and pauses where it is', () => {
    const running = start(newTimer(2), 0)
    expect(remaining(running, 30_000)).toBe(90)
    expect(isRunning(running, 30_000)).toBe(true)
    const paused = pause(running, 30_000)
    expect(remaining(paused, 999_999)).toBe(90)
    expect(remaining(start(paused, 100_000), 110_000)).toBe(80)
  })

  it('stops at zero, then counts the time since it rang', () => {
    const running = start(newTimer(1), 0)
    expect(overtime(running, 30_000)).toBe(0)
    expect(remaining(running, 90_000)).toBe(0)
    expect(isRunning(running, 90_000)).toBe(false)
    expect(overtime(running, 90_000)).toBe(30)
    expect(overtime(pause(running, 90_000), 120_000)).toBe(0)
  })

  it('adds a minute, also to a timer that already rang', () => {
    expect(remaining(addMinute(newTimer(1), 0), 0)).toBe(120)
    const rang = start(newTimer(1), 0)
    expect(remaining(addMinute(rang, 300_000), 300_000)).toBe(60)
  })

  it('formats the clock', () => {
    expect(clock(1200)).toBe('20:00')
    expect(clock(65)).toBe('01:05')
    expect(clock(3900)).toBe('1:05:00')
    expect(overdueClock(0)).toBe('00:00')
    expect(overdueClock(1)).toBe('+00:01')
    expect(overdueClock(42)).toBe('+00:42')
  })
})
