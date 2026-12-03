'use client'
import { AnimatePresence, motion } from 'motion/react'
import Link from 'next/link'
import { useRef, useState } from 'react'
import clsx from 'clsx'
import { Media } from '@/components/ui/Media'
import { flyToBag } from '@/components/ui/fly'
import { ksh } from '@/lib/format'
import type { CardProduct } from '@/lib/queries'
import { useCart } from '@/store/cart'
import { useToast } from '@/store/toast'

type Spot = { id: string; x: number; y: number; product: CardProduct }

export function ShopTheLook({
  title,
  subtitle,
  image,
  spots,
  fullLook = true,
}: {
  title: string
  subtitle: string | null
  image: string | null
  spots: Spot[]
  fullLook?: boolean
}) {
  const [active, setActive] = useState(0)
  const add = useCart((s) => s.add)
  const push = useToast((s) => s.push)
  const btn = useRef<HTMLButtonElement>(null)
  const buyable = spots.filter((s) => s.product.quickVariant)
  const total = buyable.reduce((n, s) => n + (s.product.quickVariant?.price ?? 0), 0)
  const [first, ...rest] = title.split(' ')

  function addAll() {
    for (const s of buyable) {
      const v = s.product.quickVariant!
      add({ variantId: v.id, productId: s.product.id, slug: s.product.slug, name: s.product.name, colour: v.colour, size: v.size, price: v.price, image: s.product.image })
    }
    flyToBag(btn.current, null)
    push({ title: 'The full look is in your bag', body: 'Swap shades any time in your bag', href: '/checkout' })
  }

  return (
    <section id="look" className="scroll-mt-24 bg-soft py-16 md:py-24 lg:py-28">
      <div className="container-lux grid items-center gap-10 md:gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <div className="relative aspect-[4/5] overflow-hidden rounded-3xl md:aspect-[16/13] lg:aspect-[4/5]" data-cursor="Explore">
          <Media src={image} alt={title} label="Face close-up — the full lip look, liner + colour + gloss" className="absolute inset-0" zoom={false} sizes="(min-width:1024px) 55vw, 100vw" />
          {spots.map((s, i) => (
            <motion.button
              key={s.id}
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
              aria-label={`Show ${s.product.name}`}
              aria-pressed={active === i}
              initial={{ scale: 0 }}
              whileInView={{ scale: 1 }}
              viewport={{ once: true }}
              transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.2 + i * 0.12 }}
              whileHover={{ scale: 1.15 }}
              className={clsx(
                'absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/80 text-sm transition-colors duration-300',
                active === i ? 'bg-bg text-ink' : 'hotspot-pulse bg-ink/55 text-white backdrop-blur',
              )}
              style={{ left: `${s.x}%`, top: `${s.y}%` }}
            >
              {i + 1}
            </motion.button>
          ))}
          <AnimatePresence mode="wait">
            {spots[active] && (
              <motion.div
                key={spots[active].id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="absolute bottom-3 left-3 right-3 bg-bg/95 p-3 backdrop-blur md:hidden"
              >
                <Link href={`/product/${spots[active].product.slug}`} className="flex items-center justify-between gap-3">
                  <span className="font-display text-lg">{spots[active].product.name}</span>
                  <span className="text-sm">{ksh(spots[active].product.price)} →</span>
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex flex-col gap-6 md:gap-7">
          <span className="eyebrow text-accent-text">Get the look</span>
          <h2 className="font-display text-5xl leading-none md:text-6xl">
            {first} {rest.slice(0, -1).join(' ')} <em>{rest.slice(-1)}</em>
          </h2>
          {subtitle && <p className="max-w-md font-light leading-relaxed text-muted">{subtitle}</p>}
          <ul className="flex flex-col">
            {spots.map((s, i) => (
              <li key={s.id}>
                <Link
                  href={`/product/${s.product.slug}`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  className={clsx('flex items-center gap-4 border-t border-line py-4 transition-opacity duration-300', active === i ? 'opacity-100' : 'opacity-55 hover:opacity-100')}
                >
                  <span className="h-16 w-16 shrink-0 rounded-xl bg-photo bg-cover bg-center" style={s.product.image ? { backgroundImage: `url(${s.product.image})` } : undefined} />
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="font-display text-xl">
                      {i + 1}. {s.product.name}
                    </span>
                    <span className="truncate text-[13px] text-muted">{s.product.subtitle}</span>
                  </span>
                  <span className="text-sm">{ksh(s.product.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
          {fullLook && buyable.length > 1 && (
            <button ref={btn} onClick={addAll} className="btn btn-solid w-full">
              Add the full look — {ksh(total)}
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
