'use client'

/** Animates a small swatch from the clicked element into the bag icon. */
export function flyToBag(from: HTMLElement | null, image?: string | null) {
  if (typeof window === 'undefined' || !from) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const target = Array.from(document.querySelectorAll<HTMLElement>('[data-bag-target]')).find((el) => el.offsetParent !== null)
  if (!target) return
  const a = from.getBoundingClientRect()
  const b = target.getBoundingClientRect()
  const dot = document.createElement('div')
  const size = 56
  Object.assign(dot.style, {
    position: 'fixed',
    left: `${a.left + a.width / 2 - size / 2}px`,
    top: `${a.top + a.height / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: '50%',
    zIndex: '120',
    pointerEvents: 'none',
    background: image ? `center/cover url(${image})` : 'var(--accent)',
    boxShadow: '0 10px 30px rgba(0,0,0,.25)',
  })
  document.body.appendChild(dot)
  const dx = b.left + b.width / 2 - (a.left + a.width / 2)
  const dy = b.top + b.height / 2 - (a.top + a.height / 2)
  dot
    .animate(
      [
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 120}px) scale(.7)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${dx}px, ${dy}px) scale(.18)`, opacity: 0.4 },
      ],
      { duration: 850, easing: 'cubic-bezier(.5,0,.25,1)' },
    )
    .finished.then(() => dot.remove())
}
