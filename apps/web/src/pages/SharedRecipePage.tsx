import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { api, ApiError, type PublicSharedRecipe } from '@/lib/api'
import { saveReturnPath } from '@/lib/returnAfterSignIn'
import { ConnectAiCard } from './ConnectAiCard'
import { PageShell, SiteHeader } from './PageShell'

/**
 * The page behind the link a household sends to friends after publishing a recipe (/r/:id).
 * Readable by anyone holding the link; a friend who uses Kitchen pastes the same link in their AI,
 * a friend who does not is shown how to add Kitchen to their AI and comes back here.
 *
 * The recipe was written by another household: every field is rendered as plain text by React,
 * never as HTML, and the source is not turned into a link (CLAUDE.md rule 6).
 */
export function SharedRecipePage() {
  const { t } = useTranslation()
  const { recipeId = '' } = useParams()
  useNoIndex()

  const recipe = useQuery({
    queryKey: ['shared-recipe', recipeId],
    queryFn: () => api.sharedRecipe(recipeId),
    retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
  })
  // Only to choose between "paste it in your AI" and "add Kitchen to your AI": no error shown.
  const me = useQuery({ queryKey: ['me'], queryFn: api.me, retry: false })

  useEffect(() => {
    if (!recipe.data) return
    const before = document.title
    document.title = `${recipe.data.title} · Kitchen`
    return () => {
      document.title = before
    }
  }, [recipe.data])

  if (recipe.isPending)
    return <PageShell title={t('sharedRecipe.title')}>{t('common.loading')}</PageShell>
  if (recipe.isError) {
    const notFound = recipe.error instanceof ApiError && recipe.error.status < 500
    return (
      <PageShell title={t('sharedRecipe.title')}>
        <p>{notFound ? t('sharedRecipe.notFound') : t('common.error')}</p>
      </PageShell>
    )
  }

  const signedIn = me.isSuccess && me.data.household !== null
  return (
    <div className="min-h-svh">
      <SiteHeader />
      {/* min-w-0 and wrap-anywhere: a long word or URL in the recipe wraps instead of widening the
          page (no horizontal scrollbar on phones). */}
      <main className="mx-auto flex w-full max-w-2xl min-w-0 flex-col gap-6 px-4 py-10 wrap-anywhere">
        <RecipeView recipe={recipe.data} />
        {signedIn ? (
          <>
            <PasteInYourAi link={recipe.data.link} />
            {/* Just signed up from this page: their AI does not know Kitchen yet. */}
            <ConnectAiCard />
          </>
        ) : (
          <AddKitchen />
        )}
      </main>
    </div>
  )
}

/** Shared recipes are reachable by link only: search engines must not list them. */
function useNoIndex() {
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])
}

function RecipeView({ recipe }: { recipe: PublicSharedRecipe }) {
  const { t, i18n } = useTranslation()
  const { content } = recipe
  const number = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 })
  const facts = [
    t('sharedRecipe.servings', { count: content.servings }),
    content.active_minutes != null &&
      t('sharedRecipe.activeTime', { minutes: content.active_minutes }),
    content.total_minutes != null &&
      t('sharedRecipe.totalTime', { minutes: content.total_minutes }),
    content.appliance_model && t('sharedRecipe.appliance', { model: content.appliance_model }),
  ].filter(Boolean)
  const nutrition = content.nutrition_estimate
  const nutritionFacts = nutrition
    ? [
        nutrition.calories_kcal != null && `${nutrition.calories_kcal} kcal`,
        nutrition.protein_g != null && t('sharedRecipe.protein', { grams: nutrition.protein_g }),
        nutrition.carbs_g != null && t('sharedRecipe.carbs', { grams: nutrition.carbs_g }),
        nutrition.fat_g != null && t('sharedRecipe.fat', { grams: nutrition.fat_g }),
        nutrition.fiber_g != null && t('sharedRecipe.fiber', { grams: nutrition.fiber_g }),
      ].filter(Boolean)
    : []

  return (
    // The recipe keeps its own language, whatever the page's.
    <article lang={recipe.language} className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-col gap-2 text-center">
        <h1 className="text-4xl">{recipe.title}</h1>
        <p className="text-sm text-muted-foreground" lang={i18n.language}>
          {recipe.author
            ? t('sharedRecipe.sharedBy', { author: recipe.author })
            : t('sharedRecipe.sharedAnonymously')}
          {recipe.averageRating != null &&
            ` · ${t('sharedRecipe.rating', {
              rating: number.format(recipe.averageRating),
              count: recipe.ratingCount,
            })}`}
        </p>
        {content.summary && <p>{content.summary}</p>}
        <p className="text-sm text-muted-foreground" lang={i18n.language}>
          {facts.join(' · ')}
        </p>
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="text-2xl" lang={i18n.language}>
          {t('sharedRecipe.ingredients')}
        </h2>
        <ul className="list-disc pl-6">
          {content.ingredients.map((ingredient, index) => (
            <li key={index}>
              {[
                ingredient.quantity != null && number.format(ingredient.quantity),
                ingredient.unit,
                ingredient.name,
              ]
                .filter(Boolean)
                .join(' ')}
              {ingredient.note && (
                <span className="text-muted-foreground"> ({ingredient.note})</span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-2xl" lang={i18n.language}>
          {t('sharedRecipe.steps')}
        </h2>
        <ol className="flex list-decimal flex-col gap-2 pl-6">
          {content.steps.map((step, index) => (
            <li key={index}>
              {step.text}
              {(step.duration_min != null || step.temperature != null) && (
                <span className="text-sm text-muted-foreground" lang={i18n.language}>
                  {' '}
                  (
                  {[
                    step.duration_min != null &&
                      t('sharedRecipe.minutes', { minutes: step.duration_min }),
                    step.temperature != null && `${step.temperature} °C`,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                  )
                </span>
              )}
            </li>
          ))}
        </ol>
      </section>

      {(nutritionFacts.length > 0 || content.source || (content.tags?.length ?? 0) > 0) && (
        <footer className="flex flex-col gap-1 text-sm text-muted-foreground">
          {nutritionFacts.length > 0 && (
            <p lang={i18n.language}>
              {t('sharedRecipe.nutrition')} {nutritionFacts.join(' · ')}
            </p>
          )}
          {content.tags && content.tags.length > 0 && <p>{content.tags.join(' · ')}</p>}
          {content.source && (
            <p>
              <span lang={i18n.language}>{t('sharedRecipe.source')}</span> {content.source}
            </p>
          )}
        </footer>
      )}
    </article>
  )
}

/** Signed in with a household: the link itself is all their AI needs. */
function PasteInYourAi({ link }: { link: string }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(t('sharedRecipe.prompt', { link }))
      setCopied(true)
    } catch {
      // Clipboard refused: the sentence stays on screen to copy by hand.
    }
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('sharedRecipe.addTitle')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-4">
        <p>{t('sharedRecipe.addIntro')}</p>
        <p className="w-full rounded-md bg-muted p-3 font-mono text-sm break-all">
          {t('sharedRecipe.prompt', { link })}
        </p>
        <Button onClick={() => void copy()}>
          {copied ? t('sharedRecipe.copied') : t('sharedRecipe.copy')}
        </Button>
      </CardContent>
    </Card>
  )
}

/** Not signed in (or no household yet): sign up, then come back here to connect an AI. */
function AddKitchen() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('sharedRecipe.getKitchenTitle')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-4">
        <p>{t('sharedRecipe.getKitchenIntro')}</p>
        {/* The label is long in French and Dutch: it wraps rather than widening a phone's page. */}
        <Button asChild className="h-auto min-h-12 max-w-full text-center whitespace-normal">
          {/* Google sign-in is a full-page redirect to /account, which sends the person back. */}
          <a href="/oauth2/authorization/google" onClick={() => saveReturnPath(pathname)}>
            {t('sharedRecipe.getKitchen')}
          </a>
        </Button>
      </CardContent>
    </Card>
  )
}
