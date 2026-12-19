import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import fr from './locales/fr.json'
import nl from './locales/nl.json'

export const supportedLanguages = ['fr', 'nl', 'en'] as const
export type Language = (typeof supportedLanguages)[number]

// Every visible string exists in FR, NL and EN (CLAUDE.md rule 10).
// The English file is the reference shape: the other locales must match it.
type Messages = typeof en
const resources: Record<Language, { translation: Messages }> = {
  en: { translation: en },
  fr: { translation: fr },
  nl: { translation: nl },
}

/** Picks the first supported language from the browser preferences, English otherwise. */
export function detectLanguage(preferences: readonly string[]): Language {
  for (const preference of preferences) {
    const base = preference.toLowerCase().split('-')[0]
    const match = supportedLanguages.find((language) => language === base)
    if (match) return match
  }
  return 'en'
}

/** Where the language the person picked on the site is kept, in this browser only. */
const STORAGE_KEY = 'kitchen.language'

function storedLanguage(): Language | undefined {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return supportedLanguages.find((language) => language === stored)
  } catch {
    return undefined
  }
}

/** Switches the site's language and remembers the choice for the next visits. */
export function chooseLanguage(language: Language) {
  try {
    localStorage.setItem(STORAGE_KEY, language)
  } catch {
    // Storage can be off (private browsing): the choice then lasts until the page is closed.
  }
  void i18n.changeLanguage(language)
}

// Keeps <html lang> right, for screen readers and hyphenation, and the page's title and
// description in the visitor's language (index.html holds the English ones, for crawlers that
// do not run JavaScript). A page may then set its own title (e.g. a shared recipe).
i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language
  document.title = i18n.t('meta.title')
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute('content', i18n.t('meta.description'))
})

void i18n.use(initReactI18next).init({
  resources,
  lng: storedLanguage() ?? detectLanguage(navigator.languages),
  fallbackLng: 'en',
  // React already escapes rendered values.
  interpolation: { escapeValue: false },
})

export default i18n
