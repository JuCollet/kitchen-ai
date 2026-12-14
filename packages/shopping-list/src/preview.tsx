// Development only (pnpm dev, then /preview.html): the list with made-up data, outside any AI host,
// to check its look. ?theme=dark plays a dark host, ?lang=fr|nl|en the host's language, ?done the
// list once everything is bought. Not part of the build (vite.config.ts builds shopping-list.html).
import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { withChecked, type ShoppingList } from './list'
import { messagesFor, type Language } from './messages'
import { ShoppingListView } from './ShoppingListView'
import './shopping-list.css'
import './widget.css'

const params = new URLSearchParams(location.search)
const language = (params.get('lang') ?? 'fr') as Language
const dark = params.get('theme') === 'dark'
document.documentElement.dataset.theme = dark ? 'dark' : 'light'
document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
// The host's own background around the frame (Claude's dark grey).
document.body.style.background = dark ? '#262624' : '#ffffff'

const sample: ShoppingList = {
  id: 'preview',
  title: 'Semaine du 14 décembre',
  remaining: 0,
  itemCount: 0,
  items: [
    { id: '1', name: 'poireaux', quantity: 3, aisle: 'produce', checked: false },
    { id: '2', name: 'citrons', quantity: 2, aisle: 'produce', checked: true, checkedBy: 'Alice' },
    {
      id: '3',
      name: 'coriandre fraîche',
      quantity: 1,
      unit: 'botte',
      aisle: 'produce',
      checked: false,
    },
    {
      id: '4',
      name: 'filets de cabillaud',
      quantity: 600,
      unit: 'g',
      aisle: 'meat_fish',
      checked: false,
    },
    {
      id: '5',
      name: 'lait demi-écrémé',
      quantity: 1.5,
      unit: 'l',
      aisle: 'dairy',
      checked: true,
      checkedBy: 'Julien',
    },
    { id: '6', name: 'œufs', quantity: 6, aisle: 'dairy', checked: false },
    { id: '7', name: 'riz basmati', quantity: 500, unit: 'g', aisle: 'dry_goods', checked: false },
    { id: '8', name: 'pois chiches', quantity: 2, unit: 'boîtes', aisle: 'canned', checked: false },
  ],
}

function Preview() {
  const [list, setList] = useState(() => {
    const items = sample.items.map((item) => ({
      ...item,
      checked: params.has('done') || item.checked,
    }))
    return {
      ...sample,
      items,
      itemCount: items.length,
      remaining: items.filter((i) => !i.checked).length,
    }
  })
  return (
    <ShoppingListView
      list={list}
      t={messagesFor(language)}
      locale={language}
      notice={params.has('notice') ? messagesFor(language).saveFailed : null}
      wordmark
      onToggle={(item, checked) => setList((before) => withChecked(before, item.id, checked))}
    />
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Preview />
  </StrictMode>,
)
