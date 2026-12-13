import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { ApiError, type DailyActivity } from '@/lib/api'
import { ActivityCard } from './ActivityCard'

const mocks = vi.hoisted(() => ({ adminActivity: vi.fn() }))
vi.mock('@/lib/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/api')>()
  return { ...original, api: { ...original.api, adminActivity: mocks.adminActivity } }
})

function day(date: string, users1d: number): DailyActivity {
  return {
    day: date,
    users1d,
    users7d: users1d + 2,
    users30d: users1d + 5,
    households1d: 1,
    households7d: 2,
    households30d: 3,
  }
}

describe('ActivityCard', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
  })
  afterEach(() => {
    vi.clearAllMocks()
  })

  it("shows today's counts and one bar per day to an admin", async () => {
    mocks.adminActivity.mockResolvedValue([day('2026-12-13', 4), day('2026-12-11', 1)])
    const { container } = render(<ActivityCard />)

    expect(await screen.findByText('Active users')).toBeInTheDocument()
    expect(screen.getByRole('row', { name: 'People 4 6 9' })).toBeInTheDocument()
    expect(screen.getByRole('row', { name: 'Households 1 2 3' })).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'People active each day, last 30 days' }),
    ).toBeInTheDocument()
    const titles = [...container.querySelectorAll('title')].map((title) => title.textContent)
    expect(titles).toHaveLength(30)
    expect(titles.at(-1)).toBe('Dec 13: 4 people')
    expect(titles.at(-2)).toBe('Dec 12: no data')
    expect(titles.at(-3)).toBe('Dec 11: 1 person')
  })

  it('shows nothing to anyone else', async () => {
    mocks.adminActivity.mockRejectedValue(new ApiError(404, 'not_found'))
    const { container } = render(<ActivityCard />)

    await vi.waitFor(() => expect(mocks.adminActivity).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
  })
})
