import { describe, expect, it } from 'vitest'
import { lastDays } from './activity'
import type { DailyActivity } from './api'

function day(date: string, users1d: number): DailyActivity {
  return {
    day: date,
    users1d,
    users7d: users1d,
    users30d: users1d,
    households1d: 1,
    households7d: 1,
    households30d: 1,
  }
}

describe('lastDays', () => {
  it('fills the days without data, oldest first, across a month boundary', () => {
    expect(lastDays([day('2026-12-02', 3), day('2026-11-30', 2)], 4)).toEqual([
      { day: '2026-11-29', count: null },
      { day: '2026-11-30', count: 2 },
      { day: '2026-12-01', count: null },
      { day: '2026-12-02', count: 3 },
    ])
  })
})
