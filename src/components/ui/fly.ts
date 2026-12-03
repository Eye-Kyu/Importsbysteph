'use client'

/**
 * “Item shrinks and flies into the bag / wishlist” micro-interaction.
 *
 * A ghost copy of the product photo lifts off the card (or the gallery on a
 * product page), minimises along a curved path into the header icon, morphs
 * into a circle on the way, then the icon bumps and a ring ripples out. If
 * the header icon isn't on screen (e.g. the wishlist icon on small phones) the
 * effect plays as a burst on the button instead.
 *
 * Everything animates transform/opacity/border-radius on one fixed element via
 * the Web Animations API, so it never triggers layout and stays smooth on low-end phones.
 */

type Target = 'bag' | 'wish'

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function visible(sel: string) {
  return Array.from(document.querySelectorAll<HTMLElement>(sel)).find((el) => {
    if (el.offsetParent === null) return false
    const r = el.getBoundingClientRect()
    return r.bottom > 0 && r.top < innerHeight && r.width > 0
  })
}

/** The photo the item should lift off: its card's image, else the product page gallery. */
function sourceRect(from: HTMLElement): DOMRect {
  const img =
    from.closest('[data-fly-root]')?.querySelector<HTMLElement>('img, [role="img"]') ??
    (visible('[data-fly-main] img') || visible('[data-fly-main] [role="img"]'))
  const r = img?.getBoundingClientRect()
  // Use the photo only if it is actually on screen; otherwise start from the button.
  if (r && r.width > 0 && r.bottom > 0 && r.top < innerHeight) return r
  return from.getBoundingClientRect()
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function bump(el: HTMLElement, cls: string) {
  el.classList.remove(cls)
  void el.offsetWidth
  el.classList.add(cls)
}

function ring(x: number, y: number, color: string) {
  const r = document.createElement('div')
  Object.assign(r.style, {
    position: 'fixed', left: `${x - 22}px`, top: `${y - 22}px`, width: '44px', height: '44px', borderRadius: '50%',
    border: `2px solid ${color}`, zIndex: '121', pointerEvents: 'none',
  })
  document.body.appendChild(r)
  r.animate([{ transform: 'scale(.4)', opacity: 0.9 }, { transform: 'scale(1.7)', opacity: 0 }], { duration: 550, easing: 'cubic-bezier(.2,.7,.2,1)' }).finished.then(() => r.remove())
}

/** Little hearts/dots bursting out of a point. */
export function burst(x: number, y: number, kind: Target = 'wish') {
  if (typeof window === 'undefined' || reduced()) return
  const n = 7
  for (let i = 0; i < n; i++) {
    const p = document.createElement('div')
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    const d = 26 + (i % 2) * 10
    Object.assign(p.style, {
      position: 'fixed', left: `${x - 4}px`, top: `${y - 4}px`, width: '8px', height: '8px', zIndex: '121', pointerEvents: 'none',
      background: 'var(--accent)', borderRadius: kind === 'wish' ? '50% 50% 0 50%' : '50%',
      transform: kind === 'wish' ? 'rotate(45deg)' : undefined,
    })
    document.body.appendChild(p)
    p.animate(
      [
        { transform: `translate(0,0) rotate(45deg) scale(.4)`, opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) rotate(45deg) scale(1)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${Math.cos(a) * d * 1.25}px, ${Math.sin(a) * d * 1.25}px) rotate(45deg) scale(.2)`, opacity: 0 },
      ],
      { duration: 650, easing: 'cubic-bezier(.2,.7,.2,1)', delay: i * 12 },
    ).finished.then(() => p.remove())
  }
}

function fly(from: HTMLElement | null, image: string | null | undefined, target: Target) {
  if (typeof window === 'undefined' || !from) return
  const btn = from.getBoundingClientRect()
  const to = visible(target === 'bag' ? '[data-bag-target]' : '[data-wish-target]')
  if (reduced() || !to) {
    if (!reduced()) burst(btn.left + btn.width / 2, btn.top + btn.height / 2, target)
    if (to) bump(to, 'bag-bump')
    return
  }

  const a = sourceRect(from)
  const b = to.getBoundingClientRect()
  // Ghost at the photo's size, capped so a huge gallery image doesn't cover the screen.
  const w = Math.min(a.width, 260)
  const h = Math.min(a.height, w * 1.25)
  const x0 = a.left + a.width / 2
  const y0 = a.top + a.height / 2
  const x1 = b.left + b.width / 2
  const y1 = b.top + b.height / 2
  const end = 22 / w // shrink to a 22 px dot
  // Control point above both ends gives a soft arc.
  const cx = x0 + (x1 - x0) * 0.35
  const cy = Math.max(12, Math.min(y0, y1) - Math.max(80, Math.abs(x1 - x0) * 0.25)) // never arc off the top of the screen

  const ghost = document.createElement('div')
  Object.assign(ghost.style, {
    position: 'fixed', left: `${x0 - w / 2}px`, top: `${y0 - h / 2}px`, width: `${w}px`, height: `${h}px`,
    borderRadius: '16px', zIndex: '120', pointerEvents: 'none', willChange: 'transform, opacity, border-radius',
    background: image ? `center/cover no-repeat url("${image}"), var(--photo)` : 'var(--accent)',
    boxShadow: '0 18px 40px -12px rgba(20,16,20,.45)',
  })
  document.body.appendChild(ghost)

  // Phase 1: lift and shrink a little in place. Phase 2: fly the arc while minimising.
  const frames: Keyframe[] = [
    { transform: 'translate(0,0) scale(1)', borderRadius: '16px', opacity: 1, offset: 0 },
    { transform: 'translate(0,-10px) scale(.82)', borderRadius: '18px', opacity: 1, offset: 0.18 },
  ]
  const steps = 14
  for (let i = 1; i <= steps; i++) {
    const t = ease(i / steps)
    const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1 - x0
    const y = (1 - t) * (1 - t) * (y0 - 10) + 2 * (1 - t) * t * cy + t * t * y1 - y0
    const s = 0.82 + (end - 0.82) * t
    frames.push({
      transform: `translate(${x}px, ${y}px) scale(${s})`,
      borderRadius: `${16 + (Math.max(w, h) / 2 - 16) * Math.min(1, t * 1.6)}px`,
      opacity: i === steps ? 0.85 : 1,
      offset: 0.18 + 0.82 * (i / steps),
    })
  }
  ghost.animate(frames, { duration: 900, easing: 'linear', fill: 'forwards' }).finished.then(() => {
    ghost.remove()
    bump(to, 'bag-bump')
    ring(x1, y1, 'var(--accent-text)')
    if (target === 'wish') burst(x1, y1, 'wish')
    const plus = document.createElement('span')
    plus.textContent = '+1'
    Object.assign(plus.style, { position: 'fixed', left: `${x1 + 8}px`, top: `${y1 - 18}px`, zIndex: '121', pointerEvents: 'none', fontSize: '12px', fontWeight: '600', color: 'var(--accent-text)' })
    document.body.appendChild(plus)
    plus.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-18px)', opacity: 0 }], { duration: 700, easing: 'ease-out' }).finished.then(() => plus.remove())
  })
}

export const flyToBag = (from: HTMLElement | null, image?: string | null) => fly(from, image, 'bag')
export const flyToWishlist = (from: HTMLElement | null, image?: string | null) => fly(from, image, 'wish')
