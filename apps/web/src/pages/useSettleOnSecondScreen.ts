import { useEffect, useRef } from 'react'

/** How long scrolling must pause before the page settles. */
const PAUSE_MS = 150

/**
 * Between the home page's first screen and its second, scrolling never stops halfway: when it
 * pauses there, the page glides to the screen the person was heading for (down: the second, up:
 * the top). Below the second screen's top, scrolling is left alone. Not done when the person asks
 * for reduced motion.
 *
 * CSS scroll snapping was tried first: with screens taller than the window, browsers pulled the
 * page back up while the person scrolled down.
 */
export function useSettleOnSecondScreen() {
  const screen = useRef<HTMLElement>(null)

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    let timer: ReturnType<typeof setTimeout> | undefined
    let last = window.scrollY
    let direction = 0
    let settling = false

    function settle() {
      const element = screen.current
      if (!element) return
      const target = element.getBoundingClientRect().top + window.scrollY
      const y = window.scrollY
      if (y <= 0 || y >= target - 1) {
        settling = false
        return
      }
      settling = true
      window.scrollTo({ top: direction > 0 ? target : 0, behavior: 'smooth' })
    }

    function onScroll() {
      const y = window.scrollY
      if (y !== last) direction = Math.sign(y - last)
      last = y
      clearTimeout(timer)
      // The page's own glide: let it finish.
      if (settling) {
        timer = setTimeout(() => (settling = false), PAUSE_MS)
        return
      }
      timer = setTimeout(settle, PAUSE_MS)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      clearTimeout(timer)
    }
  }, [])

  return screen
}
