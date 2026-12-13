import type { DailyActivity } from './api'

/**
 * The last `count` days ending on the most recent day of the report, oldest first, with null for a
 * day the server has no counts for (the API was down that day, or the counting had not started).
 */
export function lastDays(days: DailyActivity[], count: number) {
  const byDay = new Map(days.map((day) => [day.day, day.users1d]))
  const end = new Date(`${days[0].day}T00:00:00Z`)
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(end)
    date.setUTCDate(end.getUTCDate() - (count - 1 - index))
    const day = date.toISOString().slice(0, 10)
    return { day, count: byDay.get(day) ?? null }
  })
}
