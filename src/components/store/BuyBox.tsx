'use client'
import { AnimatePresence, motion } from 'motion/react'
import { Heart, MessageCircle, PackageCheck, ShieldCheck, Clock, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import clsx from 'clsx'
import { SameDayCutoff } from '@/components/ui/Countdown'
import { flyToBag, flyToWishlist } from '@/components/ui/fly'
import { ksh } from '@/lib/format'
import { familyOf } from '@/lib/shade'
import { useCart } from '@/store/cart'
import { useToast } from '@/store/toast'
import { useWishlist } from '@/store/wishlist'
import { useShadePreview } from '@/store/shade'
import Link from 'next/link'
import { waLink } from './WhatsAppFab'

type V = { id: string; colour: string; colourHex: string; size: string; stock: number; price: number | null; image?: string | null }

export type BuyBoxProduct = {
  id: string
  slug: string
  name: string
  subtitle: string | null
  type: string | null
  brand: { name: string; slug: string } | null
  price: number
  badge: string | null
  description: string
  details: string[]
  image: string | null
  swatchNote: string | null
  variants: V[]
}

const FAMILY_NOTE: Record<string, string> = {
  nude: 'Nude — your-lips-but-better',
  brown: 'Brown — warm, rich, 90s',
  pink: 'Pink — soft and flirty',
  red: 'Red — classic statement',
  berry: 'Berry — deep and moody',
}

export function BuyBox({
  p,
  cutoffHour,
  lowStock,
  showStock,
  children,
}: {
  p: BuyBoxProduct
  cutoffHour: number
  lowStock: number
  showStock: boolean
  children?: React.ReactNode
}) {
  const colours = useMemo(() => {
    const out: { name: string; hex: string; image: string | null }[] = []
    for (const v of p.variants) {
      const c = out.find((x) => x.name === v.colour)
      if (!c) out.push({ name: v.colour, hex: v.colourHex, image: v.image ?? null })
      else if (!c.image && v.image) c.image = v.image
    }
    return out
  }, [p.variants])
  const firstInStock = p.variants.find((v) => v.stock > 0) ?? p.variants[0]
  // Open on a shade (the first in stock) so its photo shows straight away.
  const [colour, setColour] = useState<string | null>(firstInStock?.colour ?? null)
  const sizes = p.variants.filter((v) => v.colour === (colour ?? firstInStock?.colour))
  const [size, setSize] = useState<string | null>(sizes.length === 1 ? sizes[0].size : null)
  const [guide, setGuide] = useState(false)
  const [shake, setShake] = useState(0)
  const [added, setAdded] = useState(false)
  const [barVisible, setBarVisible] = useState(false)
  const btn = useRef<HTMLButtonElement>(null)
  const add = useCart((s) => s.add)
  const setOpen = useCart((s) => s.setOpen)
  const push = useToast((s) => s.push)
  const wished = useWishlist((s) => s.ids.includes(p.id))
  const setPreview = useShadePreview((s) => s.set)
  const shadeImage = (name: string | null) => (name ? (colours.find((c) => c.name === name)?.image ?? null) : null)
  // What the gallery shows when no swatch is hovered: the picked shade's photo, else the cover.
  const rest = () => setPreview(p.id, shadeImage(colour))
  const toggleWish = useWishlist((s) => s.toggle)

  const variant = colour ? (sizes.find((v) => v.size === size) ?? null) : null
  const price = variant?.price ?? sizes[0]?.price ?? p.price
  const multiShade = colours.length > 1
  const shadeStock = (name: string) => p.variants.filter((v) => v.colour === name).reduce((n, v) => n + v.stock, 0)

  useEffect(() => {
    if (sizes.length === 1) setSize(sizes[0].size)
    else if (size && !sizes.find((v) => v.size === size)) setSize(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colour])

  // Keep the gallery on the picked shade; clear the preview when leaving the page.
  useEffect(() => {
    setPreview(p.id, shadeImage(colour))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colour, p.id])
  useEffect(() => () => setPreview(p.id, null), [p.id, setPreview])

  // Sticky add-to-bag on phones once the main button scrolls away
  useEffect(() => {
    if (!btn.current) return
    const io = new IntersectionObserver(([e]) => setBarVisible(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 })
    io.observe(btn.current)
    return () => io.disconnect()
  }, [])

  const pickedName = [multiShade ? variant?.colour : null, sizes.length > 1 ? variant?.size : null].filter(Boolean).join(', ')
  let note: { text: string; urgent: boolean } | null = null
  if (variant) {
    if (variant.stock === 0) note = { text: `${pickedName || 'This one'} is sold out — we’ll message you when it’s back`, urgent: true }
    else if (showStock && variant.stock <= Math.min(lowStock, 3)) note = { text: `Only ${variant.stock} left${pickedName ? ` in ${pickedName}` : ''}`, urgent: true }
    else note = { text: 'In stock — ready to ship today', urgent: false }
  } else if (showStock && multiShade) {
    const low = colours.filter((c) => {
      const n = shadeStock(c.name)
      return n > 0 && n <= 2
    })
    if (low.length) note = { text: `Selling fast: ${low.map((c) => c.name).join(', ')}`, urgent: true }
  }

  function onAdd() {
    if (!colour && firstInStock) {
      setShake((n) => n + 1)
      return
    }
    if (!variant) {
      setShake((n) => n + 1)
      return
    }
    if (variant.stock === 0) {
      window.open(waLink(`Hi Steph, please let me know when the ${p.name} in ${variant.colour} is back 💜`), '_blank')
      return
    }
    const image = shadeImage(variant.colour) ?? p.image
    add({ variantId: variant.id, productId: p.id, slug: p.slug, name: p.name, colour: variant.colour, size: variant.size, price, image })
    flyToBag(btn.current, image)
    push({ title: 'Added to your bag', body: `${p.name}${multiShade ? ` · ${variant.colour}` : ''}`, image, href: '/checkout' })
    setAdded(true)
    setTimeout(() => setAdded(false), 2400)
  }

  const label = !variant
    ? !colour
      ? 'Choose a shade'
      : sizes.length > 1
        ? 'Choose a size'
        : 'Add to bag'
    : variant.stock === 0
      ? 'Notify me when it’s back'
      : `Add to bag — ${ksh(price)}`

  return (
    <div className="flex flex-col gap-6 md:gap-7">
      <div className="flex flex-col gap-3">
        {(p.brand || p.badge) && (
          <span className="eyebrow flex flex-wrap gap-x-3 text-accent-text">
            {p.brand && (
              <Link href={`/brand/${p.brand.slug}`} className="hover:underline">
                {p.brand.name}
              </Link>
            )}
            {p.badge && <span>{p.badge}</span>}
          </span>
        )}
        <h1 className="font-display text-[clamp(38px,6vw,56px)] font-normal leading-[1]">{p.name}</h1>
        {p.subtitle && <span className="text-sm text-muted">{p.subtitle}</span>}
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={price} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} className="text-xl tabular-nums">
            {ksh(price)}
          </motion.span>
        </AnimatePresence>
      </div>
      {p.description && <p className="font-light leading-relaxed text-muted">{p.description}</p>}

      {children}

      {multiShade && (
        <fieldset className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <legend className="eyebrow">
              Shade — <span className="text-muted">{colour ?? `${colours.length} to choose from`}</span>
            </legend>
            <button onClick={() => setGuide(true)} className="link-underline min-h-11 shrink-0 text-[11px] uppercase tracking-[0.14em]">
              Shade guide
            </button>
          </div>
          <motion.div
            key={`s${shake}`}
            animate={shake && !colour ? { x: [0, -8, 8, -5, 5, 0] } : undefined}
            transition={{ duration: 0.45 }}
            className="flex flex-wrap gap-2.5"
          >
            {colours.map((c) => {
              const out = shadeStock(c.name) === 0
              const on = c.name === colour
              return (
                <button
                  key={c.name}
                  onClick={() => setColour(c.name)}
                  onMouseEnter={() => setPreview(p.id, c.image)}
                  onMouseLeave={rest}
                  onFocus={() => setPreview(p.id, c.image)}
                  onBlur={rest}
                  aria-label={`${c.name}${out ? ' (sold out)' : ''}`}
                  aria-pressed={on}
                  title={c.name}
                  className="relative h-12 w-12 rounded-full p-1"
                >
                  <span className={clsx('relative block h-full w-full overflow-hidden rounded-full border border-line', out && 'opacity-45')} style={{ background: c.hex }}>
                    {out && <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 rotate-45 bg-bg" />}
                  </span>
                  {on && (
                    <motion.span layoutId={`ring-${p.id}`} className="absolute inset-0 rounded-full border-2 border-ink" transition={{ type: 'spring', stiffness: 400, damping: 30 }} />
                  )}
                </button>
              )
            })}
          </motion.div>
        </fieldset>
      )}

      {sizes.length > 1 && (
        <fieldset className="flex flex-col gap-3">
          <legend className="eyebrow mb-3">Size</legend>
          <motion.div
            key={shake}
            animate={shake && colour ? { x: [0, -8, 8, -5, 5, 0] } : undefined}
            transition={{ duration: 0.45 }}
            className="grid grid-cols-2 gap-2"
          >
            {sizes.map((v) => {
              const on = v.size === size
              const out = v.stock === 0
              return (
                <button
                  key={v.id}
                  onClick={() => setSize(v.size)}
                  aria-pressed={on}
                  className={clsx(
                    'relative flex min-h-16 flex-col items-center justify-center rounded-xl border text-sm transition-colors duration-300',
                    on ? 'border-ink bg-ink text-bg' : 'border-line hover:border-ink',
                    out && !on && 'text-muted line-through',
                  )}
                >
                  <span>{v.size}</span>
                  <span className={clsx('text-xs', on ? 'text-bg/75' : 'text-muted')}>{ksh(v.price ?? p.price)}</span>
                </button>
              )
            })}
          </motion.div>
        </fieldset>
      )}

      <AnimatePresence mode="wait">
        {note && (
          <motion.p
            key={note.text}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={clsx('-mt-2 flex items-center gap-2 text-[13px]', note.urgent ? 'text-accent-text' : 'text-muted')}
          >
            <span className={clsx('h-1.5 w-1.5 rounded-full', note.urgent ? 'animate-pulse bg-accent-text' : 'bg-muted')} />
            {note.text}
          </motion.p>
        )}
      </AnimatePresence>

      <div className="flex gap-2">
        <button ref={btn} onClick={onAdd} className={clsx('btn min-h-14 flex-1', variant?.stock === 0 ? 'btn-line' : 'btn-solid')}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={added ? 'added' : label} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }}>
              {added ? 'Added ✓' : label}
            </motion.span>
          </AnimatePresence>
        </button>
        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={(e) => {
            if (!wished) flyToWishlist(e.currentTarget, p.image)
            toggleWish(p.id)
          }}
          aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
          aria-pressed={wished}
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-ink"
        >
          <Heart size={20} strokeWidth={1.4} className={clsx('transition-all', wished && 'scale-110 fill-accent stroke-accent-text')} />
        </motion.button>
      </div>
      {added && (
        <button onClick={() => setOpen(true)} className="link-underline -mt-3 self-start text-[11px] uppercase tracking-[0.14em]">
          View bag
        </button>
      )}

      <ul className="flex flex-col border-t border-line text-sm">
        <li className="flex gap-3.5 border-b border-line py-4 leading-snug">
          <Clock size={19} strokeWidth={1.4} className="shrink-0" />
          <SameDayCutoff cutoffHour={cutoffHour} />
        </li>
        <li className="flex gap-3.5 border-b border-line py-4 leading-snug">
          <ShieldCheck size={19} strokeWidth={1.4} className="shrink-0" />
          <span>100% authentic import, sealed for hygiene.</span>
        </li>
        <li className="flex gap-3.5 border-b border-line py-4 leading-snug">
          <PackageCheck size={19} strokeWidth={1.4} className="shrink-0" />
          <span>All sales are final: no returns or exchanges. Not sure of your shade? Take the Lip Match quiz first.</span>
        </li>
        <li>
          <a
            href={waLink(`Hi Steph, which shade of the ${p.name} would suit me? 💄`)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex gap-3.5 border-b border-line py-4 leading-snug"
          >
            <MessageCircle size={19} strokeWidth={1.4} className="shrink-0" />
            <span>
              Torn between shades? <span className="link-underline">Ask Steph on WhatsApp</span>
            </span>
          </a>
        </li>
      </ul>

      {p.details.length > 0 && (
        <details className="group border-b border-line pb-4">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between eyebrow">
            Details & ingredients <span className="text-lg transition-transform duration-300 group-open:rotate-45">+</span>
          </summary>
          <ul className="mt-2 flex flex-col gap-1.5 text-sm text-muted">
            {p.details.map((d) => (
              <li key={d}>— {d}</li>
            ))}
          </ul>
        </details>
      )}

      {/* Phone sticky bar */}
      <AnimatePresence>
        {barVisible && (
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.4, ease: [0.2, 0.7, 0.2, 1] }}
            className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur-lg md:hidden"
            style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
          >
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-display text-lg leading-tight">{p.name}</span>
              <span className="text-xs text-muted">
                {ksh(price)}
                {colour && multiShade ? ` · ${colour}` : ''}
              </span>
            </div>
            <button
              onClick={() => (variant ? onAdd() : btn.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }))}
              className="btn btn-solid min-h-12 px-5"
            >
              {variant ? (variant.stock === 0 ? 'Notify me' : 'Add to bag') : !colour ? 'Choose shade' : 'Choose size'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Shade guide drawer — bottom sheet on phones, side panel from tablet */}
      <AnimatePresence>
        {guide && (
          <>
            <motion.div className="fixed inset-0 z-[80] bg-ink/35" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setGuide(false)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Shade guide"
              className="fixed inset-x-0 bottom-0 z-[81] max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-bg p-6 md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[460px] md:rounded-none md:p-8"
              initial={{ y: '100%', x: 0 }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-display text-3xl">Shade guide</h2>
                <button onClick={() => setGuide(false)} aria-label="Close shade guide" className="-mr-2 flex h-11 w-11 items-center justify-center">
                  <X size={20} />
                </button>
              </div>
              {p.swatchNote && <p className="mb-5 text-sm text-muted">{p.swatchNote}</p>}
              <ul className="flex flex-col">
                {colours.map((c) => {
                  const out = shadeStock(c.name) === 0
                  return (
                    <li key={c.name}>
                      <button
                        onClick={() => {
                          setColour(c.name)
                          setGuide(false)
                        }}
                        className={clsx('flex w-full items-center gap-4 border-b border-line py-3 text-left transition-colors hover:bg-soft', c.name === colour && 'bg-soft')}
                      >
                        <span className="h-12 w-12 shrink-0 rounded-full border border-line" style={{ background: c.hex }} />
                        <span className="flex flex-1 flex-col">
                          <span className="font-medium">{c.name}</span>
                          <span className="text-[13px] text-muted">{FAMILY_NOTE[familyOf(c.hex)]}</span>
                        </span>
                        <span className={clsx('text-xs', out ? 'text-accent-text' : 'text-muted')}>{out ? 'Sold out' : 'In stock'}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
              <p className="mt-5 text-sm leading-relaxed text-muted">
                Screens show colour differently, so swatches are a guide. Not sure?{' '}
                <a className="link-underline text-ink" href={waLink(`Hi Steph, which shade of the ${p.name} would suit my skin tone?`)} target="_blank" rel="noopener noreferrer">
                  Ask Steph on WhatsApp
                </a>{' '}
                and she’ll pick for you.
              </p>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
