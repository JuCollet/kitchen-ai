// Reads index.html from disk: Node's types, for this test only (the app runs in the browser).
/// <reference types="node" />
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import en from '@/i18n/locales/en.json'
import fr from '@/i18n/locales/fr.json'
import nl from '@/i18n/locales/nl.json'

/** index.html as served, before any JavaScript: what crawlers and link previews read. */
const indexHtml = new DOMParser().parseFromString(
  readFileSync(path.resolve(import.meta.dirname, '../index.html'), 'utf8'),
  'text/html',
)

function meta(selector: string) {
  return indexHtml.querySelector(`meta[${selector}]`)?.getAttribute('content')
}

describe('index.html', () => {
  it('describes the site with the English texts of en.json', () => {
    expect(indexHtml.title).toBe(en.meta.title)
    expect(meta('name="description"')).toBe(en.meta.description)
    expect(meta('property="og:title"')).toBe(en.meta.title)
    expect(meta('property="og:description"')).toBe(en.meta.description)
    expect(meta('property="og:image:alt"')).toBe(en.home.mascotAlt)
  })

  it('has valid structured data, with the same description', () => {
    const script = indexHtml.querySelector('script[type="application/ld+json"]')
    const data = JSON.parse(script?.textContent ?? '') as {
      '@graph': { '@type': string; description?: string }[]
    }
    const app = data['@graph'].find((node) => node['@type'] === 'WebApplication')
    expect(app?.description).toBe(en.meta.description)
  })

  it('names one canonical address, and absolute URLs for link previews', () => {
    const canonical = indexHtml.querySelector('link[rel="canonical"]')?.getAttribute('href')
    expect(canonical).toBe('https://mochi.julco.dev/')
    expect(meta('property="og:url"')).toBe(canonical)
    expect(meta('property="og:image"')).toMatch(/^https:\/\/mochi\.julco\.dev\//)
  })
})

describe('the page title and description', () => {
  afterEach(async () => {
    document.head.querySelector('meta[name="description"]')?.remove()
    await i18n.changeLanguage('en')
  })

  it('follow the language', async () => {
    const description = document.createElement('meta')
    description.name = 'description'
    document.head.appendChild(description)

    for (const [language, messages] of [
      ['fr', fr],
      ['nl', nl],
      ['en', en],
    ] as const) {
      await i18n.changeLanguage(language)
      expect(document.title).toBe(messages.meta.title)
      expect(description.content).toBe(messages.meta.description)
      expect(document.documentElement.lang).toBe(language)
    }
  })
})
