import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { lastDays } from '@/lib/activity'
import { api, type DailyActivity } from '@/lib/api'

/** Days shown in the chart, today included. */
const CHART_DAYS = 30

const WIDTH = 300
const HEIGHT = 96
const GAP = 2

/**
 * Active users and households, for Kitchen's admins only. The server answers 404 to anyone else,
 * and the card then shows nothing: the account page looks the same as before for everyone else.
 */
export function ActivityCard() {
  const { t } = useTranslation()
  const [days, setDays] = useState<DailyActivity[] | null>(null)

  useEffect(() => {
    // Any failure (404 for non-admins, or an error) hides the card.
    api.adminActivity().then(setDays, () => setDays(null))
  }, [])

  const today = days?.[0]
  if (!today) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('account.activity.title')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">{t('account.activity.intro')}</p>
        <table className="w-full table-fixed text-sm tabular-nums">
          <thead>
            <tr className="text-muted-foreground">
              {/* Numbers and their headings right-aligned, so each heading sits over its column. */}
              <th className="w-[34%]" />
              <th className="text-right font-normal">{t('account.activity.day')}</th>
              <th className="text-right font-normal">{t('account.activity.week')}</th>
              <th className="text-right font-normal">{t('account.activity.month')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th className="text-left font-normal">{t('account.activity.users')}</th>
              <td className="text-right text-lg font-semibold">{today.users1d}</td>
              <td className="text-right text-lg font-semibold">{today.users7d}</td>
              <td className="text-right text-lg font-semibold">{today.users30d}</td>
            </tr>
            <tr>
              <th className="text-left font-normal">{t('account.activity.households')}</th>
              <td className="text-right text-lg font-semibold">{today.households1d}</td>
              <td className="text-right text-lg font-semibold">{today.households7d}</td>
              <td className="text-right text-lg font-semibold">{today.households30d}</td>
            </tr>
          </tbody>
        </table>
        <DailyUsersChart days={days} />
      </CardContent>
    </Card>
  )
}

/** One bar per day: people active that day, over the last 30 days. A day without data has no bar. */
function DailyUsersChart({ days }: { days: DailyActivity[] }) {
  const { t, i18n } = useTranslation()
  const series = lastDays(days, CHART_DAYS)
  const max = Math.max(1, ...series.map((point) => point.count ?? 0))
  const slot = WIDTH / series.length
  const format = (day: string) =>
    new Date(`${day}T00:00:00Z`).toLocaleDateString(i18n.language, {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    })

  return (
    <figure className="flex flex-col gap-1">
      <figcaption className="text-sm font-medium">
        {t('account.activity.chartTitle', { days: CHART_DAYS })}
      </figcaption>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-24 w-full"
        role="img"
        aria-label={t('account.activity.chartTitle', { days: CHART_DAYS })}
        preserveAspectRatio="none"
      >
        <line
          x1={0}
          x2={WIDTH}
          y1={HEIGHT - 0.5}
          y2={HEIGHT - 0.5}
          className="stroke-border"
          strokeWidth={1}
        />
        {series.map((point, index) => {
          const label =
            point.count === null
              ? t('account.activity.noData', { date: format(point.day) })
              : t('account.activity.barLabel', { date: format(point.day), count: point.count })
          const height = point.count ? Math.max(2, (point.count / max) * (HEIGHT - 4)) : 0
          return (
            <g key={point.day}>
              {/* The whole column is the hover target, wider and taller than the bar. */}
              <rect x={index * slot} y={0} width={slot} height={HEIGHT} fill="transparent">
                <title>{label}</title>
              </rect>
              {height > 0 && (
                <rect
                  x={index * slot + GAP / 2}
                  y={HEIGHT - height}
                  width={slot - GAP}
                  height={height}
                  rx={1.5}
                  className="pointer-events-none fill-primary"
                />
              )}
            </g>
          )
        })}
      </svg>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{format(series[0].day)}</span>
        <span>{t('account.activity.max', { value: max })}</span>
        <span>{format(series[series.length - 1].day)}</span>
      </div>
    </figure>
  )
}
