import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { cn } from '@/lib/utils'

/** The home page's big "Start" button, at the top and the bottom: red outline, red on hover. */
export function StartLink({ className }: { className?: string }) {
  const { t } = useTranslation()

  return (
    <Link
      to="/sign-in"
      className={cn(
        'inline-flex items-center justify-center rounded-xl border-[3px] border-brand bg-white px-11 py-2 font-ui text-xl font-bold uppercase tracking-[0.1em] text-brand transition-colors hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/40',
        className,
      )}
    >
      {t('home.start')}
    </Link>
  )
}
