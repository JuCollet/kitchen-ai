import { useTranslation } from 'react-i18next'
import { chooseLanguage, supportedLanguages } from '@/i18n'
import { cn } from '@/lib/utils'

/** Each language's name in itself, the same whatever the site's current language. */
const NAMES = { fr: 'Français', nl: 'Nederlands', en: 'English' } as const

/** A discreet FR · NL · EN choice. The current language is underlined. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { t, i18n } = useTranslation()

  return (
    <nav aria-label={t('common.language')} className={cn('flex items-center', className)}>
      {supportedLanguages.map((language) => {
        const current = i18n.language === language
        return (
          <button
            key={language}
            type="button"
            lang={language}
            title={NAMES[language]}
            aria-label={NAMES[language]}
            aria-pressed={current}
            onClick={() => chooseLanguage(language)}
            className={cn(
              'rounded-md px-2 py-1 font-ui text-xs font-semibold uppercase tracking-[0.1em] transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ink/30',
              current
                ? 'text-ink underline decoration-2 underline-offset-4'
                : 'text-muted-foreground hover:text-ink',
            )}
          >
            {language}
          </button>
        )
      })}
    </nav>
  )
}
