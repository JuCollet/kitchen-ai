import type { App, McpUiHostContext } from '@modelcontextprotocol/ext-apps'
import { useApp } from '@modelcontextprotocol/ext-apps/react'
import { useEffect, useState } from 'react'
import { CookingView } from './CookingView'
import { languageOf, messagesFor } from './messages'
import { recipeOf, type CookingRecipe } from './recipe'

/**
 * Talks to the host (Claude, ChatGPT…) through the MCP Apps bridge: receives the result of
 * start_cooking, asks for full screen, and sends "I'd like to rate it" as the person's message at
 * the end. It makes no network request and calls no tool: the recipe is all it needs.
 */
export function Widget() {
  const [recipe, setRecipe] = useState<CookingRecipe | null>(null)
  const [context, setContext] = useState<McpUiHostContext | undefined>()

  const { app, isConnected, error } = useApp({
    appInfo: { name: 'kitchen-cooking', version: '1.0.0' },
    capabilities: {},
    // Handlers must be set before the handshake: the host may send the result right after it.
    onAppCreated: (created: App) => {
      created.ontoolresult = (result) => setRecipe(recipeOf(result.structuredContent))
      created.onhostcontextchanged = () => setContext({ ...created.getHostContext() })
    },
  })

  useEffect(() => {
    if (isConnected && app) setContext(app.getHostContext())
  }, [app, isConnected])

  useWakeLock(recipe != null)

  const locale = context?.locale ?? navigator.language
  const t = messagesFor(languageOf(locale))
  const canFullscreen = context?.availableDisplayModes?.includes('fullscreen') ?? false
  const fullscreen = canFullscreen ? context?.displayMode === 'fullscreen' : null

  async function toggleFullscreen() {
    if (!app) return
    try {
      await app.requestDisplayMode({ mode: fullscreen ? 'inline' : 'fullscreen' })
    } catch {
      // The host refused: the view stays where it is.
    }
  }

  /** True when the host put the message in the conversation, so the AI starts the rating. */
  async function rate(): Promise<boolean> {
    if (!app || !recipe) return false
    try {
      const result = await app.sendMessage({
        role: 'user',
        content: [{ type: 'text', text: t.doneMessage(recipe.title) }],
      })
      return !result.isError
    } catch {
      // The host does not take messages from widgets: the view asks the person to do it.
      return false
    }
  }

  if (error) return <p className="kc kc-status">{t.error}</p>
  if (!isConnected || !recipe) return <p className="kc kc-status">{t.connecting}</p>
  return (
    <CookingView
      recipe={recipe}
      t={t}
      locale={locale}
      fullscreen={fullscreen}
      onToggleFullscreen={toggleFullscreen}
      onRate={rate}
    />
  )
}

/**
 * Keeps the screen on while cooking, when the host lets the frame do it (Screen Wake Lock API;
 * the frame needs the screen-wake-lock permission, which hosts may not grant).
 */
function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let cancelled = false
    async function acquire() {
      try {
        if (document.visibilityState !== 'visible') return
        const acquired = await navigator.wakeLock.request('screen')
        if (cancelled) void acquired.release()
        else lock = acquired
      } catch {
        // Not allowed here: the screen follows the device's settings.
      }
    }
    void acquire()
    // The lock is dropped when the page is hidden: take it again when it comes back.
    document.addEventListener('visibilitychange', acquire)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', acquire)
      void lock?.release()
    }
  }, [active])
}
