'use client'
import { AnimatePresence, motion } from 'motion/react'
import { Heart } from 'lucide-react'
import Link from 'next/link'
import { useRef, useState } from 'react'
import clsx from 'clsx'
import { Media } from '@/components/ui/Media'
import { flyToBag, flyToWishlist } from '@/components/ui/fly'
import { ksh } from '@/lib/format'
import type { CardProduct } from '@/lib/queries'
import { useCart } from '@/store/cart'
import { useToast } from '@/store/toast'
import { useWishlist } from '@/store/wishlist'

export function stockNudge(p: CardProduct, threshold: number) {
  if (p.totalStock === 0) return 'Sold out'
  if (p.lowest && p.lowest.stock <= Math.min(2, threshold) && p.shadeCount > 1) return `Only ${p.lowest.stock} left in ${p.lowest.shade}`
  if (p.totalStock <= threshold) return `Only ${p.totalStock} left`
  return null
}

export function ProductCard({
  p,
  showStock = true,
  lowStock = 3,
  priority,
  className,
  tone = 'default',
}: {
  p: CardProduct
  showStock?: boolean
  lowStock?: number
  priority?: boolean
  className?: string
  tone?: 'default' | 'dark'
}) {
  const add = useCart((s) => s.add)
  const push = useToast((s) => s.push)
  const wished = useWishlist((s) => s.ids.includes(p.id))
  const toggleWish = useWishlist((s) => s.toggle)
  const [picking, setPicking] = useState(false)
  const btn = useRef<HTMLButtonElement>(null)
  const nudge = showStock ? stockNudge(p, lowStock) : null
  const tag = nudge ?? p.badge

  function addVariant(v: CardProduct['options'][number], el: HTMLElement | null) {
    add({ variantId: v.id, productId: p.id, slug: p.slug, name: p.name, colour: v.colour, size: v.size, price: v.price, image: p.image })
    flyToBag(el, p.image)
    push({ title: 'Added to your bag', body: p.shadeCount > 1 ? `${p.name} · ${v.colour}` : p.name, image: p.image, href: '/checkout' })
    setPicking(false)
  }

  function quickAdd() {
    const inStock = p.options.filter((o) => o.stock > 0)
    if (inStock.length === 1 || p.options.length === 1) return addVariant(inStock[0] ?? p.options[0], btn.current)
    setPicking(true)
  }

  return (
    <article data-fly-root className={clsx('group zoom-host flex flex-col gap-3 md:gap-4', className)} onMouseLeave={() => setPicking(false)}>
      <div className="relative">
        <Link href={`/product/${p.slug}`} data-cursor="View" className="block" aria-label={p.name}>
          <Media
            src={p.image}
            alt={p.name}
            label={p.type === 'bundle' ? 'The set, flat-lay on white' : 'Product on white + swatch'}
            className="aspect-[4/5] w-full rounded-2xl"
            priority={priority}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 45vw, 70vw"
          />
          {p.hoverImage && (
            <Media src={p.hoverImage} alt="" className="absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
          )}
        </Link>

        {tag && (
          <span
            className={clsx(
              'pointer-events-none absolute left-3 top-3 rounded-full px-2.5 py-1.5 text-[10px] uppercase tracking-[0.14em] md:text-[11px]',
              nudge ? 'bg-bg text-accent-text' : 'bg-accent text-accent-ink',
            )}
          >
            {tag}
          </span>
        )}

        <motion.button
          whileTap={{ scale: 0.8 }}
          onClick={(e) => {
            if (!wished) flyToWishlist(e.currentTarget, p.image)
            toggleWish(p.id)
          }}
          aria-label={wished ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
          aria-pressed={wished}
          className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full text-ink"
        >
          <motion.span key={String(wished)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}>
            <Heart size={19} strokeWidth={1.4} className={clsx(wished && 'fill-accent stroke-accent-text')} />
          </motion.span>
        </motion.button>

        {p.totalStock > 0 && (
          <div className="absolute inset-x-3 bottom-3">
            <AnimatePresence mode="wait" initial={false}>
              {picking ? (
                <motion.div
                  key="shades"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 12 }}
                  className="flex flex-col gap-2 rounded-2xl bg-bg p-3"
                >
                  <span className="text-[10px] uppercase tracking-[0.16em] text-muted">Tap a shade to add</span>
                  <div className="flex flex-wrap gap-1.5">
                    {p.options.map((o) => (
                      <button
                        key={o.id}
                        disabled={o.stock === 0}
                        onClick={(e) => addVariant(o, e.currentTarget)}
                        aria-label={`Add ${o.colour}${o.stock === 0 ? ' (sold out)' : ''}`}
                        title={o.colour}
                        className="h-9 w-9 rounded-full border-2 border-bg ring-1 ring-line transition-transform hover:scale-110 hover:ring-ink disabled:opacity-35 disabled:hover:scale-100"
                        style={{ background: o.colourHex }}
                      />
                    ))}
                  </div>
                </motion.div>
              ) : (
                <motion.button
                  key="quick"
                  ref={btn}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  onClick={quickAdd}
                  className="btn btn-solid min-h-11 w-full md:min-h-12 lg:translate-y-2 lg:opacity-0 lg:transition-all lg:duration-500 lg:group-hover:translate-y-0 lg:group-hover:opacity-100 lg:focus-visible:translate-y-0 lg:focus-visible:opacity-100"
                >
                  {p.options.length > 1 ? `Choose shade · ${p.shadeCount}` : 'Quick add'}
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1">
        {p.brand && (
          <Link href={`/brand/${p.brand.slug}`} className="eyebrow self-start text-[10px] text-accent-text hover:underline">
            {p.brand.name}
          </Link>
        )}
        <div className="flex items-baseline justify-between gap-3">
          <Link href={`/product/${p.slug}`} className="font-display text-lg leading-tight md:text-[22px]">
            {p.name}
          </Link>
          <span className="shrink-0 text-sm tabular-nums">
            {p.fromPrice && <span className="text-muted">From </span>}
            {ksh(p.price)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className={clsx('truncate text-xs md:text-[13px]', tone === 'dark' ? 'text-muted' : 'text-muted')}>
            {p.benefit ?? p.subtitle}
          </span>
          {p.colours.length > 1 && (
            <span className="flex shrink-0 items-center gap-1" aria-label={`${p.colours.length} shades`}>
              {p.colours.slice(0, 5).map((c) => (
                <span key={c.name} className="h-3 w-3 rounded-full border border-line" style={{ background: c.hex }} />
              ))}
              {p.colours.length > 5 && <span className="text-[11px] text-muted">+{p.colours.length - 5}</span>}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
