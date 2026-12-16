'use client'
import { Moon, Sun } from 'lucide-react'
import { useLayoutEffect, useState } from 'react'
import { flushSync } from 'react-dom'

type Theme = 'day' | 'night'

/** Light & Dark switch with a circular reveal from the button (View Transitions API). */
export function ThemeToggle({ withLabel = true }: { withLabel?: boolean }) {
  const [theme, setTheme] = useState<Theme>('day')

  // Re-apply the theme before paint: in dev, Strict Mode's remount resets <html>
  // attributes and clears the data-theme set by the inline script. No-op in production.
  useLayoutEffect(() => {
    let t: Theme = 'day'
    try {
      const saved = localStorage.getItem('ibs-theme')
      t = saved === 'day' || saved === 'night'
        ? saved
        : matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day'
    } catch {}
    document.documentElement.dataset.theme = t
    setTheme(t)
  }, [])

  function apply(next: Theme) {
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('ibs-theme', next)
    } catch {}
    setTheme(next)
  }

  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    const next: Theme = theme === 'day' ? 'night' : 'day'
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }
    if (!doc.startViewTransition || reduced) return apply(next)

    const r = e.currentTarget.getBoundingClientRect()
    const cx = r.left + r.width / 2
    const cy = r.top + r.height / 2
    const radius = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy))
    const t = doc.startViewTransition(() => flushSync(() => apply(next)))
    t.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${cx}px ${cy}px)`, `circle(${radius}px at ${cx}px ${cy}px)`] },
        { duration: 750, easing: 'cubic-bezier(.2,.7,.2,1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
  }

  const night = theme === 'night'
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={night ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={night}
      className="group flex h-11 items-center gap-2 rounded-full border border-line px-3 text-[11px] uppercase tracking-[0.16em] transition-colors hover:border-ink md:px-4"
    >
      <span className="relative block h-4 w-4">
        <Sun size={16} strokeWidth={1.5} className="absolute inset-0 transition-all duration-500 group-aria-pressed:-rotate-90 group-aria-pressed:scale-0" />
        <Moon size={16} strokeWidth={1.5} className="absolute inset-0 rotate-90 scale-0 transition-all duration-500 group-aria-pressed:rotate-0 group-aria-pressed:scale-100" />
      </span>
      {withLabel && <span className="hidden sm:inline">{night ? 'Dark' : 'Light'}</span>}
    </button>
  )
}
