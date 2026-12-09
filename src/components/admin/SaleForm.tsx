'use client'
import { AnimatePresence, motion } from 'motion/react'
import { Banknote, CreditCard, Minus, Plus, Search, Smartphone, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import clsx from 'clsx'
import { recordSale } from '@/app/admin/actions'
import { HEARD_FROM, HEARD_OTHER, ksh } from '@/lib/format'
import { ActionNotice, Field, SubmitButton, useAction } from './ui'

export type SaleProduct = {
  id: string
  name: string
  image: string | null
  variants: { id: string; colour: string; colourHex: string; size: string; stock: number; price: number }[]
}
type Line = { key: string; productId: string; variantId: string; qty: number; price: number }

const PAYMENTS = [
  { k: 'CASH', label: 'Cash', Icon: Banknote },
  { k: 'MPESA', label: 'M-Pesa', Icon: Smartphone },
  { k: 'CARD', label: 'Card', Icon: CreditCard },
] as const

const key = () => Math.random().toString(36).slice(2)

export function SaleForm({ products }: { products: SaleProduct[] }) {
  const [state, action] = useAction(recordSale)
  const [lines, setLines] = useState<Line[]>([])
  const [q, setQ] = useState('')
  const [payment, setPayment] = useState<(typeof PAYMENTS)[number]['k']>('CASH')
  const [heard, setHeard] = useState('')

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products])
  const results = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return []
    return products.filter((p) => p.name.toLowerCase().includes(t) || p.variants.some((v) => v.colour.toLowerCase().includes(t))).slice(0, 8)
  }, [q, products])

  const usedOf = (variantId: string, except?: string) => lines.filter((l) => l.variantId === variantId && l.key !== except).reduce((n, l) => n + l.qty, 0)

  function addProduct(p: SaleProduct) {
    const v = p.variants.find((x) => x.stock - usedOf(x.id) > 0) ?? p.variants[0]
    setLines((ls) => [...ls, { key: key(), productId: p.id, variantId: v.id, qty: 1, price: v.price }])
    setQ('')
  }
  const upd = (k: string, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === k ? { ...l, ...patch } : l)))
  const total = lines.reduce((n, l) => n + l.price * l.qty, 0)
  const short = lines.some((l) => {
    const v = byId.get(l.productId)?.variants.find((x) => x.id === l.variantId)
    return !v || usedOf(l.variantId) > v.stock
  })

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="lines" value={JSON.stringify(lines.map(({ variantId, qty, price }) => ({ variantId, qty, price })))} />
      <input type="hidden" name="payment" value={payment} />
      <ActionNotice state={state} />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="flex flex-col gap-4 border border-line bg-card p-5 md:p-6">
          <h2 className="font-display text-2xl">What they’re buying</h2>
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  if (results[0]) addProduct(results[0])
                }
              }}
              placeholder="Search a product or shade"
              aria-label="Search products"
              className="field h-12 pl-9"
            />
            {results.length > 0 && (
              <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-80 overflow-y-auto border border-line bg-card shadow-xl">
                {results.map((p) => {
                  const left = p.variants.reduce((n, v) => n + v.stock, 0)
                  return (
                    <li key={p.id}>
                      <button type="button" onClick={() => addProduct(p)} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-soft">
                        <span className="h-12 w-10 shrink-0 bg-photo bg-cover bg-center" style={p.image ? { backgroundImage: `url(${p.image})` } : undefined} />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-sm">{p.name}</span>
                          <span className="text-xs text-muted">
                            {p.variants.length} shade{p.variants.length === 1 ? '' : 's'} · {left} in stock
                          </span>
                        </span>
                        <Plus size={16} className="text-muted" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
            {q.trim() && results.length === 0 && <p className="mt-2 text-xs text-muted">No live products match “{q}”.</p>}
          </div>

          {lines.length === 0 ? (
            <p className="border border-dashed border-line p-8 text-center text-sm text-muted">Search above and tap a product to add it.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              <AnimatePresence initial={false}>
                {lines.map((l) => {
                  const p = byId.get(l.productId)!
                  const v = p.variants.find((x) => x.id === l.variantId)!
                  const left = v.stock - usedOf(v.id, l.key)
                  const over = l.qty > left
                  return (
                    <motion.li
                      key={l.key}
                      layout
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 30, transition: { duration: 0.2 } }}
                      className="grid grid-cols-[56px_1fr_auto] gap-x-3 gap-y-2 py-3"
                    >
                      <span className="row-span-2 h-[70px] w-14 bg-photo bg-cover bg-center" style={p.image ? { backgroundImage: `url(${p.image})` } : undefined} />
                      <span className="flex min-w-0 flex-col gap-1.5">
                        <span className="truncate text-sm">{p.name}</span>
                        {p.variants.length > 1 ? (
                          <select
                            aria-label="Shade"
                            value={l.variantId}
                            onChange={(e) => {
                              const nv = p.variants.find((x) => x.id === e.target.value)!
                              upd(l.key, { variantId: nv.id, price: nv.price })
                            }}
                            className="field h-10 text-sm"
                          >
                            {p.variants.map((x) => (
                              <option key={x.id} value={x.id}>
                                {x.colour} · {x.size} ({x.stock} in stock)
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="flex items-center gap-2 text-xs text-muted">
                            <span className="h-3 w-3 rounded-full border border-line" style={{ background: v.colourHex }} />
                            {v.colour} · {v.size} · {v.stock} in stock
                          </span>
                        )}
                      </span>
                      <button type="button" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} aria-label="Remove item" className="flex h-10 w-10 items-center justify-center text-muted hover:text-accent-text">
                        <Trash2 size={16} />
                      </button>
                      <span className="col-span-2 flex flex-wrap items-center gap-3">
                        <span className="flex items-center border border-line">
                          <button type="button" aria-label="One less" onClick={() => upd(l.key, { qty: Math.max(1, l.qty - 1) })} className="flex h-10 w-10 items-center justify-center">
                            <Minus size={14} />
                          </button>
                          <span className="w-8 text-center text-sm tabular-nums">{l.qty}</span>
                          <button type="button" aria-label="One more" onClick={() => upd(l.key, { qty: l.qty + 1 })} className="flex h-10 w-10 items-center justify-center">
                            <Plus size={14} />
                          </button>
                        </span>
                        <label className="flex items-center gap-2 text-xs text-muted">
                          KSh
                          <input
                            type="number"
                            min={0}
                            aria-label="Price each"
                            value={l.price}
                            onChange={(e) => upd(l.key, { price: Math.max(0, Number(e.target.value) || 0) })}
                            className="field h-10 w-24 text-sm"
                          />
                          each
                        </label>
                        <span className="ml-auto text-sm tabular-nums">{ksh(l.price * l.qty)}</span>
                        {over && <span className="w-full text-xs text-accent-text">Only {Math.max(left, 0)} left in stock.</span>}
                      </span>
                    </motion.li>
                  )
                })}
              </AnimatePresence>
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-4 border border-line bg-card p-5 md:p-6 lg:self-start">
          <h2 className="font-display text-2xl">Payment</h2>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="How the client paid">
            {PAYMENTS.map(({ k, label, Icon }) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={payment === k}
                onClick={() => setPayment(k)}
                className={clsx('flex min-h-16 flex-col items-center justify-center gap-1 border text-sm transition-colors', payment === k ? 'border-ink bg-soft' : 'border-line hover:border-ink/40')}
              >
                <Icon size={18} strokeWidth={1.5} />
                {label}
              </button>
            ))}
          </div>
          {payment !== 'CASH' && (
            <Field label={payment === 'MPESA' ? 'M-Pesa code' : 'Card reference (optional)'} hint={payment === 'MPESA' ? 'From the confirmation SMS, e.g. SLK4H7XY2Q' : undefined}>
              <input name="reference" className="field uppercase" autoComplete="off" />
            </Field>
          )}
          <Field label="Client name (optional)">
            <input name="customerName" placeholder="Walk-in customer" className="field" />
          </Field>
          <Field label="Client phone (optional)" hint="Lets you send them a WhatsApp thank-you from the order.">
            <input name="phone" type="tel" inputMode="tel" placeholder="07…" className="field" />
          </Field>
          <Field label="Where did they hear about us? (optional)">
            <select name="heardFrom" value={heard} onChange={(e) => setHeard(e.target.value)} className="field">
              <option value="">Not asked</option>
              {HEARD_FROM.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
              <option value={HEARD_OTHER}>{HEARD_OTHER}…</option>
            </select>
          </Field>
          {heard === HEARD_OTHER && (
            <Field label="Where exactly?">
              <input name="heardFromOther" maxLength={60} placeholder="e.g. a billboard, an event" className="field" />
            </Field>
          )}
          <dl className="flex items-baseline justify-between border-t border-line pt-4">
            <dt className="text-sm text-muted">{lines.reduce((n, l) => n + l.qty, 0)} item(s)</dt>
            <dd className="font-display text-3xl tabular-nums">{ksh(total)}</dd>
          </dl>
          {lines.length > 0 && !short ? (
            <SubmitButton variant="accent" className="w-full">
              Record sale · {ksh(total)}
            </SubmitButton>
          ) : (
            <button type="button" disabled className="btn btn-accent min-h-12 w-full opacity-50">
              {short ? 'Not enough stock' : 'Add an item first'}
            </button>
          )}
        </section>
      </div>
    </form>
  )
}
