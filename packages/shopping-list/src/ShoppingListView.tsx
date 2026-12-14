import { aisleName, type Messages } from './messages'
import { groupByAisle, type ShoppingItem, type ShoppingList } from './list'
import { Wordmark } from './Wordmark'

type Props = {
  list: ShoppingList
  t: Messages
  locale: string
  /** Shown above the list, for example when a change could not be saved. */
  notice?: string | null
  /** The "mochi." wordmark in the corner: in the widget, not on the site (its header has the logo). */
  wordmark?: boolean
  onToggle: (item: ShoppingItem, checked: boolean) => void
}

/**
 * The shopping list itself, shared by the MCP App widget and the site's fallback page: pure
 * display, the caller does the talking. Every text from the household is rendered as text, never
 * as HTML (CLAUDE.md rule 6).
 */
export function ShoppingListView({ list, t, locale, notice, wordmark, onToggle }: Props) {
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 })
  const bought = list.items.filter((item) => item.checked).length
  const progress = list.items.length ? Math.round((bought / list.items.length) * 100) : 0
  return (
    <section className="ksl">
      <header className="ksl-header">
        <div className="ksl-heading">
          <h1 className="ksl-title">{list.title}</h1>
          {wordmark && <Wordmark className="ksl-wordmark" />}
        </div>
        <p className={list.remaining === 0 ? 'ksl-remaining ksl-all-done' : 'ksl-remaining'}>
          {list.remaining === 0 && (
            <span className="ksl-badge" aria-hidden="true">
              <CheckMark />
            </span>
          )}
          {list.remaining === 0 ? t.allDone : t.remaining(list.remaining)}
        </p>
        <div className="ksl-progress" aria-hidden="true">
          <span className="ksl-progress-bar" style={{ width: `${progress}%` }} />
        </div>
      </header>
      {notice && (
        <p className="ksl-notice" role="alert">
          {notice}
        </p>
      )}
      {groupByAisle(list.items).map(([aisle, items]) => (
        <section key={aisle} className="ksl-aisle">
          <h2 className="ksl-aisle-name">{aisleName(t, aisle)}</h2>
          <ul className="ksl-items">
            {items.map((item) => (
              <li key={item.id} className={item.checked ? 'ksl-item ksl-checked' : 'ksl-item'}>
                <label className="ksl-label">
                  <input
                    type="checkbox"
                    className="ksl-checkbox"
                    checked={item.checked}
                    onChange={(event) => onToggle(item, event.target.checked)}
                  />
                  <span className="ksl-box" aria-hidden="true">
                    <CheckMark />
                  </span>
                  <span className="ksl-text">
                    <span className="ksl-name">{item.name}</span>
                    {item.checked && item.checkedBy && (
                      <span className="ksl-by">{t.checkedBy(item.checkedBy)}</span>
                    )}
                  </span>
                  {item.quantity != null && (
                    <span className="ksl-quantity">
                      {number.format(item.quantity)}
                      {item.unit ? ` ${item.unit}` : ''}
                    </span>
                  )}
                </label>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  )
}

/** The tick drawn in a checked box and in the "everything is bought" badge. */
function CheckMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  )
}
