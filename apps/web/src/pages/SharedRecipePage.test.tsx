import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { takeReturnPath } from '@/lib/returnAfterSignIn'
import { SharedRecipePage } from './SharedRecipePage'

const id = '0199a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b'

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const recipe = {
  id,
  title: 'Chicken <b>Alice</b>',
  language: 'en',
  author: null,
  content: {
    summary: 'Crispy. <img src=x onerror=alert(1)>',
    servings: 4,
    active_minutes: 10,
    total_minutes: 30,
    ingredients: [
      { name: 'chicken thighs', quantity: 800, unit: 'g', aisle: 'meat_fish', note: 'skin on' },
    ],
    steps: [
      { text: 'Air fry until golden.', duration_min: 20, appliance_mode: null, temperature: 200 },
    ],
    tags: ['easy'],
    nutrition_estimate: null,
    benefits: [],
    source: 'https://example.com/chicken',
    appliance_model: 'Ninja Speedi',
  },
  averageRating: 8.5,
  ratingCount: 2,
  publishedAt: '2026-12-01T10:00:00Z',
  link: `https://kitchen.julco.dev/r/${id}`,
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/r/${id}`]}>
        <Routes>
          <Route path="/r/:recipeId" element={<SharedRecipePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

/** Answers by path: the recipe and /api/me are fetched in parallel. */
function serve(recipeResponse: () => Response, meResponse: () => Response) {
  fetchMock.mockImplementation((input) =>
    Promise.resolve(String(input).startsWith('/api/me') ? meResponse() : recipeResponse()),
  )
}

const fetchMock = vi.fn<typeof fetch>()

describe('SharedRecipePage', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    fetchMock.mockReset()
    sessionStorage.clear()
    document.head.querySelectorAll('meta[name=robots]').forEach((meta) => meta.remove())
  })

  it('shows the recipe as plain text to a visitor, and offers to add Kitchen', async () => {
    serve(
      () => jsonResponse(200, recipe),
      () => jsonResponse(401, {}),
    )
    renderPage()

    expect(await screen.findByRole('heading', { name: 'Chicken <b>Alice</b>' })).toBeInTheDocument()
    // Written by another household: shown as text, never interpreted as HTML.
    expect(screen.getByText('Crispy. <img src=x onerror=alert(1)>')).toBeInTheDocument()
    expect(document.querySelector('img[src=x]')).toBeNull()
    expect(screen.getByText(/Shared anonymously · 8.5\/10 \(2 ratings\)/)).toBeInTheDocument()
    expect(screen.getByText('800 g chicken thighs')).toBeInTheDocument()
    expect(screen.getByText(/Air fry until golden\./)).toBeInTheDocument()
    // The source is text, not a link.
    expect(screen.queryByRole('link', { name: /example\.com/ })).toBeNull()
    expect(document.head.querySelector('meta[name=robots]')?.getAttribute('content')).toBe(
      'noindex',
    )

    const getKitchen = await screen.findByRole('link', { name: 'Add Kitchen to my AI' })
    expect(getKitchen).toHaveAttribute('href', '/oauth2/authorization/google')
    getKitchen.addEventListener('click', (event) => event.preventDefault())
    getKitchen.click()
    expect(takeReturnPath()).toBe(`/r/${id}`)
  })

  it('gives a signed-in person the sentence to paste in their AI', async () => {
    serve(
      () => jsonResponse(200, { ...recipe, author: 'The Martins' }),
      () =>
        jsonResponse(200, {
          user: { id, email: 'bob@example.com', displayName: 'Bob', locale: 'en' },
          household: { id, name: 'Bob', role: 'owner' },
        }),
    )
    renderPage()

    expect(await screen.findByText(/Shared by The Martins/)).toBeInTheDocument()
    expect(
      await screen.findByText(`Add this Kitchen recipe to my book: ${recipe.link}`),
    ).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Add Kitchen to my AI' })).toBeNull()
  })

  it('says so when the recipe is withdrawn or unknown', async () => {
    serve(
      () => jsonResponse(404, { code: 'not_found' }),
      () => jsonResponse(401, {}),
    )
    renderPage()

    expect(
      await screen.findByText(
        'This recipe does not exist, or is no longer shared by its household.',
      ),
    ).toBeInTheDocument()
  })
})
