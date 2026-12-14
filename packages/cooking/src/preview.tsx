// Development only (pnpm dev, then /preview.html): the cooking view with a made-up recipe, outside
// any AI host, to check its look. ?theme=dark plays a dark host around the view, ?lang=fr|nl|en
// the host's language, ?quick a 6-second timer on step 2 (to see it past zero). Not part of the build (vite.config.ts builds cooking.html).
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { CookingView } from './CookingView'
import { messagesFor, type Language } from './messages'
import type { CookingRecipe } from './recipe'
import './cooking.css'

const params = new URLSearchParams(location.search)
const language = (params.get('lang') ?? 'fr') as Language
// The host's own background around the frame (Claude's dark grey).
document.body.style.background = params.get('theme') === 'dark' ? '#262624' : '#ffffff'

const recipe: CookingRecipe = {
  recipeId: 'preview',
  title: 'Curry de pois chiches au lait de coco',
  servings: 4,
  totalMinutes: 35,
  appliance: 'Ninja Speedi',
  ingredients: [
    { name: 'pois chiches', quantity: 600, unit: 'g', note: 'égouttés' },
    { name: 'lait de coco', quantity: 400, unit: 'ml' },
    { name: 'pâte de curry rouge', quantity: 1.5, unit: 'c. à s.' },
    { name: 'riz basmati', quantity: 300, unit: 'g' },
    { name: 'oignon', quantity: 1 },
    { name: 'coriandre fraîche', note: 'pour servir' },
  ],
  steps: [
    { text: "Rincer le riz et le mettre dans la cuve avec 450 ml d'eau." },
    {
      text: "Faire revenir l'oignon émincé avec la pâte de curry.",
      durationMin: params.has('quick') ? 0.1 : 4,
      applianceMode: 'sear_saute',
      temperature: 200,
    },
    {
      text: 'Ajouter les pois chiches et le lait de coco, poser la grille, cuire.',
      durationMin: 20,
      applianceMode: 'rapid_cooker',
      temperature: 180,
    },
    { text: 'Parsemer de coriandre et servir bien chaud.' },
  ],
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <div style={{ maxWidth: 900, margin: '0 auto', padding: 8 }}>
      <CookingView
        recipe={recipe}
        t={messagesFor(language)}
        locale={language}
        fullscreen={false}
        onToggleFullscreen={() => {}}
        onRate={() => {}}
      />
    </div>
  </StrictMode>,
)
