'use client'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, Lock, Smartphone, CreditCard, Check } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import clsx from 'clsx'
import { HEARD_FROM, HEARD_OTHER, ksh, normalizePhone } from '@/lib/format'
import type { DeliveryOption } from '@/lib/settings'
import { cartSubtotal, useCart } from '@/store/cart'

type Stage = { kind: 'form' } | { kind: 'waiting'; id: string; number: number } | { kind: 'failed'; id: string; message: string }

export function CheckoutForm({ delivery, cutoffHour, card }: { delivery: DeliveryOption[]; cutoffHour: number; card: 'live' | 'mock' | 'off' }) {
  const router = useRouter()
  const { items, clear } = useCart()
  const [mounted, setMounted] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [method, setMethod] = useState(delivery[0]?.id ?? '')
  const [address, setAddress] = useState('')
  const [gift, setGift] = useState(false)
  const [giftNote, setGiftNote] = useState('')
  const [heard, setHeard] = useState('')
  const [heardOther, setHeardOther] = useState('')
  const [pay, setPay] = useState<'MPESA' | 'CARD'>('MPESA')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [stage, setStage] = useState<Stage>({ kind: 'form' })
  const [summaryOpen, setSummaryOpen] = useState(false)

  useEffect(() => {
    setMounted(true)
    try {
      const saved = JSON.parse(localStorage.getItem('ibs-checkout') || '{}')
      if (saved.name) setName(saved.name)
      if (saved.phone) setPhone(saved.phone)
      if (saved.email) setEmail(saved.email)
      if (saved.address) setAddress(saved.address)
    } catch {}
  }, [])

  const d = delivery.find((x) => x.id === method)
  const subtotal = cartSubtotal(items)
  const total = subtotal + (d?.fee ?? 0)
  const phoneOk = !!normalizePhone(phone)
  const isCard = pay === 'CARD'
  const emailOk = /^[^s@]+@[^s@]+.[^s@]+$/.test(email.trim())

  function validate() {
    const e: Record<string, string> = {}
    if (name.trim().length < 2) e.name = 'Your name, please'
    if (!phoneOk) e.phone = isCard ? 'A mobile number like 0712 345 678' : 'A Safaricom number like 0712 345 678'
    if (isCard && !emailOk) e.email = 'Your email, for the card receipt'
    if (method !== 'pickup' && address.trim().length < 4) e.address = 'Where should we deliver?'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setBusy(true)
    try {
      localStorage.setItem('ibs-checkout', JSON.stringify({ name, phone, email, address }))
    } catch {}
    const r = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        phone,
        email,
        delivery: method,
        address,
        giftWrap: gift,
        giftNote: gift ? giftNote : undefined,
        heardFrom: (heard === HEARD_OTHER ? heardOther.trim() || HEARD_OTHER : heard) || undefined,
        payment: pay,
        items: items.map((i) => ({ variantId: i.variantId, qty: i.qty })),
      }),
    })
    const j = await r.json()
    if (!r.ok) {
      setBusy(false)
      setErrors({ form: j.error ?? 'Something went wrong.', ...(j.field ? { [j.field]: j.error } : {}) })
      return
    }
    // Card: off to the secure card page (Paystack, or the test page in test mode). The bag
    // is emptied on the order page once the payment is confirmed.
    if (j.redirect) {
      window.location.assign(j.redirect)
      return
    }
    setBusy(false)
    setStage({ kind: 'waiting', id: j.id, number: j.number })
  }

  // Poll while the customer confirms on their phone
  const stageRef = useRef(stage)
  stageRef.current = stage
  useEffect(() => {
    if (stage.kind !== 'waiting') return
    const t = setInterval(async () => {
      const r = await fetch(`/api/orders/${stage.id}`, { cache: 'no-store' })
      const j = await r.json()
      if (j.status === 'PAID') {
        clearInterval(t)
        clear()
        router.push(`/order/${stage.id}`)
      } else if (j.status === 'FAILED') {
        clearInterval(t)
        setStage({ kind: 'failed', id: stage.id, message: friendly(j.message) })
      }
    }, 2500)
    return () => clearInterval(t)
  }, [stage, clear, router])

  async function retry() {
    if (stage.kind !== 'failed') return
    setBusy(true)
    const r = await fetch(`/api/orders/${stage.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone }) })
    setBusy(false)
    if (r.ok) setStage({ kind: 'waiting', id: stage.id, number: 0 })
    else setStage({ ...stage, message: 'We couldn’t reach M-Pesa just now. Please try again in a moment.' })
  }

  if (!mounted) return <div className="min-h-[60vh]" />

  if (!items.length && stage.kind === 'form') {
    return (
      <div className="container-lux flex min-h-[60vh] flex-col items-center justify-center gap-5 py-20 text-center">
        <h1 className="font-display text-5xl">Your bag is empty.</h1>
        <Link href="/shop" className="btn btn-solid">
          Continue shopping
        </Link>
      </div>
    )
  }

  const Summary = (
    <div className="flex flex-col gap-5">
      <ul className="flex flex-col gap-4">
        {items.map((i) => (
          <li key={i.variantId} className="flex items-center gap-4">
            <span className="relative h-16 w-16 shrink-0 rounded-xl bg-photo bg-cover bg-center" style={i.image ? { backgroundImage: `url(${i.image})` } : undefined}>
              <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-[11px] text-bg">{i.qty}</span>
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-display text-lg">{i.name}</span>
              <span className="text-xs text-muted">
                {i.colour} · {i.size}
              </span>
            </span>
            <span className="text-sm tabular-nums">{ksh(i.price * i.qty)}</span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => setGift(!gift)}
        aria-pressed={gift}
        className="flex min-h-12 items-center gap-3 border-y border-line py-3 text-left text-sm"
      >
        <span className={clsx('flex h-5 w-5 items-center justify-center border border-ink transition-colors', gift && 'bg-ink text-bg')}>
          <AnimatePresence>{gift && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><Check size={12} /></motion.span>}</AnimatePresence>
        </span>
        <span className="flex-1">Gift wrap with a handwritten note</span>
        <span className="text-xs text-muted">Complimentary</span>
      </button>
      <AnimatePresence>
        {gift && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <label htmlFor="note" className="mb-1.5 block text-xs text-muted">
              Your note (we’ll write it by hand)
            </label>
            <textarea id="note" maxLength={240} value={giftNote} onChange={(e) => setGiftNote(e.target.value)} rows={3} className="field h-auto py-3" />
          </motion.div>
        )}
      </AnimatePresence>
      <dl className="flex flex-col gap-2.5 text-sm">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd className="tabular-nums">{ksh(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Delivery</dt>
          <dd className="tabular-nums">{d ? (d.fee ? ksh(d.fee) : 'Free') : '—'}</dd>
        </div>
        <div className="flex justify-between border-t border-line pt-3 font-display text-2xl">
          <dt>Total</dt>
          <dd className="tabular-nums">{ksh(total)}</dd>
        </div>
      </dl>
    </div>
  )

  return (
    <div className="container-lux pb-24 pt-6 md:pt-10">
      <div className="mb-6 flex items-center justify-between md:mb-10">
        <h1 className="font-display text-5xl md:text-6xl">Checkout</h1>
        <span className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-muted">
          <Lock size={13} /> Secure
        </span>
      </div>

      {/* Phones & tablets: collapsible summary */}
      <div className="mb-8 border border-line lg:hidden">
        <button type="button" onClick={() => setSummaryOpen(!summaryOpen)} aria-expanded={summaryOpen} className="flex min-h-14 w-full items-center justify-between px-4 text-sm">
          <span className="flex items-center gap-2">
            {summaryOpen ? 'Hide' : 'Show'} order summary
            <ChevronDown size={16} className={clsx('transition-transform duration-300', summaryOpen && 'rotate-180')} />
          </span>
          <span className="font-display text-xl tabular-nums">{ksh(total)}</span>
        </button>
        <AnimatePresence initial={false}>
          {summaryOpen && (
            <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
              <div className="border-t border-line p-4">{Summary}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="grid gap-12 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
        <form onSubmit={submit} noValidate className="flex flex-col gap-10 md:gap-12">
          <fieldset className="flex flex-col gap-4">
            <legend className="eyebrow mb-4">1 · You</legend>
            <div className="grid gap-4 md:grid-cols-2">
              <Field id="name" label="Full name" error={errors.name}>
                <input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="field" aria-invalid={!!errors.name} />
              </Field>
              <Field id="phone" label={isCard ? 'Phone number (for delivery)' : 'M-Pesa phone number'} error={errors.phone}>
                <div className="relative">
                  <input
                    id="phone"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="0712 345 678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="field pr-10"
                    aria-invalid={!!errors.phone}
                  />
                  <AnimatePresence>
                    {phoneOk && (
                      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute right-3 top-1/2 -translate-y-1/2 text-accent-text">
                        <Check size={18} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              </Field>
            </div>
            <Field id="email" label={isCard ? 'Email (for your card receipt)' : 'Email (optional, for your receipt)'} error={errors.email}>
              <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" aria-invalid={!!errors.email} />
            </Field>
            <p className="text-[13px] text-muted">No account needed.</p>
            <div role="group" aria-labelledby="heard-label" className="mt-2 flex flex-col gap-3">
              <span id="heard-label" className="text-[13px] text-muted">
                How did you hear about us? <span className="opacity-70">(optional)</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {[...HEARD_FROM, HEARD_OTHER].map((h) => {
                  const on = heard === h
                  return (
                    <button
                      key={h}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setHeard(on ? '' : h)}
                      className={clsx(
                        'min-h-10 rounded-full border px-4 text-[13px] transition-colors duration-300',
                        on ? 'border-ink bg-ink text-bg' : 'border-line hover:border-ink/50',
                      )}
                    >
                      {h}
                    </button>
                  )
                })}
              </div>
              <AnimatePresence initial={false}>
                {heard === HEARD_OTHER && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <input
                      aria-label="Where did you hear about us?"
                      maxLength={60}
                      placeholder="Tell us where"
                      value={heardOther}
                      onChange={(e) => setHeardOther(e.target.value)}
                      className="field"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-3">
            <legend className="eyebrow mb-4">2 · Delivery</legend>
            <p className="-mt-1 text-[13px] text-muted">
              Order by {cutoffHour > 12 ? cutoffHour - 12 + ' pm' : cutoffHour + ' am'} for same-day delivery in Nairobi. Pick your zone:
            </p>
            <div className="flex flex-col overflow-hidden rounded-2xl border border-line">
              {delivery.map((o, i) => {
                const on = o.id === method
                return (
                  <label
                    key={o.id}
                    className={clsx(
                      'flex cursor-pointer items-start gap-4 px-4 py-3.5 transition-colors duration-300 md:px-5',
                      i > 0 && 'border-t border-line',
                      on ? 'bg-soft' : 'hover:bg-soft/60',
                    )}
                  >
                    <input type="radio" name="delivery" value={o.id} checked={on} onChange={() => setMethod(o.id)} className="sr-only" />
                    <span className={clsx('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border', on ? 'border-ink bg-ink' : 'border-muted')}>
                      {on && <motion.span layoutId="dot" className="h-2 w-2 rounded-full bg-bg" />}
                    </span>
                    <span className="flex flex-1 flex-col gap-0.5">
                      <span className="text-[15px] font-medium">{o.title}</span>
                      {o.sub && <span className="text-[13px] leading-snug text-muted">{o.sub}</span>}
                    </span>
                    <span className={clsx('shrink-0 text-sm tabular-nums', !o.fee && 'font-medium text-accent-text')}>{o.fee ? ksh(o.fee) : 'FREE'}</span>
                  </label>
                )
              })}
            </div>
            <AnimatePresence initial={false}>
              {method !== 'pickup' && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden pt-2">
                  <Field
                    id="address"
                    label={
                      method === 'mtaani'
                        ? 'Your location and preferred Pick Up Mtaani agent'
                        : method === 'super-metro'
                          ? 'Town and Super Metro stage'
                          : method === 'countrywide'
                            ? 'Town and courier office'
                            : 'Building, street and area (e.g. Kilimani)'
                    }
                    error={errors.address}
                  >
                    <input id="address" autoComplete="street-address" value={address} onChange={(e) => setAddress(e.target.value)} className="field" aria-invalid={!!errors.address} />
                  </Field>
                </motion.div>
              )}
            </AnimatePresence>
          </fieldset>

          <fieldset className="flex flex-col gap-3">
            <legend className="eyebrow mb-4">3 · Payment</legend>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ['MPESA', 'M-Pesa', 'Prompt on your phone', Smartphone],
                  ['CARD', 'Card', card === 'off' ? 'Coming soon' : card === 'mock' ? 'Visa · Mastercard (test)' : 'Visa · Mastercard', CreditCard],
                ] as const
              ).map(([k, t, sub, Icon]) => (
                <button
                  key={k}
                  type="button"
                  disabled={k === 'CARD' && card === 'off'}
                  onClick={() => setPay(k)}
                  aria-pressed={pay === k}
                  className={clsx('flex min-h-20 flex-col items-center justify-center gap-1 border transition-colors', pay === k ? 'border-ink bg-card' : 'border-line hover:border-ink/40', k === 'CARD' && card === 'off' && 'opacity-50')}
                >
                  <Icon size={18} strokeWidth={1.4} />
                  <span className="text-[15px]">{t}</span>
                  <span className="text-[11px] text-muted">{sub}</span>
                </button>
              ))}
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={pay}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                className="text-[13px] leading-relaxed text-muted"
              >
                {isCard ? (
                  <>
                    <Lock size={12} className="mr-1 inline -translate-y-px" />
                    You’ll pay on a secure card page{card === 'live' ? ' run by Paystack' : ''}, then come straight back here. We never see or store your card number.
                  </>
                ) : (
                  <>
                    You’ll get a prompt on <strong className="font-medium text-ink">{phoneOk ? phone : 'your phone'}</strong>. Enter your M-Pesa PIN and you’re done — no paybill numbers to type.
                  </>
                )}
              </motion.p>
            </AnimatePresence>
          </fieldset>

          {errors.form && (
            <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} role="alert" className="border-l-2 border-accent bg-soft px-4 py-3 text-sm">
              {errors.form}
            </motion.p>
          )}

          <button disabled={busy} className="btn btn-solid min-h-16 w-full text-[13px]">
            {busy ? <Spinner /> : isCard ? `Pay ${ksh(total)} by card` : `Pay ${ksh(total)} with M-Pesa`}
          </button>
          <p className="-mt-6 text-center text-xs text-muted">100% authentic imports · All sales are final</p>
        </form>

        <aside className="hidden lg:block">
          <div className="sticky top-28 rounded-3xl bg-soft p-8">
            <h2 className="mb-6 font-display text-3xl">Your bag</h2>
            {Summary}
          </div>
        </aside>
      </div>

      {/* Waiting for M-Pesa */}
      <AnimatePresence>
        {stage.kind !== 'form' && (
          <motion.div className="fixed inset-0 z-[90] flex items-end justify-center bg-ink/50 backdrop-blur-sm md:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div
              role="alertdialog"
              aria-live="assertive"
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 60, opacity: 0 }}
              className="flex w-full max-w-md flex-col items-center gap-5 bg-bg px-6 pb-10 pt-10 text-center md:p-10"
            >
              {stage.kind === 'waiting' ? (
                <>
                  <motion.div animate={{ rotate: [0, -10, 10, -6, 6, 0] }} transition={{ repeat: Infinity, repeatDelay: 1.6, duration: 0.6 }} className="flex h-16 w-16 items-center justify-center rounded-full bg-soft">
                    <Smartphone size={28} strokeWidth={1.3} />
                  </motion.div>
                  <h2 className="font-display text-3xl">Check your phone</h2>
                  <p className="text-sm leading-relaxed text-muted">
                    We’ve sent an M-Pesa prompt to <strong className="font-medium text-ink">{phone}</strong> for <strong className="font-medium text-ink">{ksh(total)}</strong>. Enter your PIN to confirm — this page updates by itself.
                  </p>
                  <div className="h-0.5 w-40 overflow-hidden bg-line">
                    <motion.div className="h-full w-1/3 bg-accent" animate={{ x: ['-100%', '300%'] }} transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }} />
                  </div>
                </>
              ) : (
                <>
                  <h2 className="font-display text-3xl">Payment didn’t go through</h2>
                  <p className="text-sm leading-relaxed text-muted">{stage.message}</p>
                  <Field id="retry-phone" label="M-Pesa number">
                    <input id="retry-phone" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="field text-center" />
                  </Field>
                  <button onClick={retry} disabled={busy || !phoneOk} className="btn btn-solid w-full">
                    {busy ? <Spinner /> : 'Send the prompt again'}
                  </button>
                  <button onClick={() => setStage({ kind: 'form' })} className="link-underline min-h-11 text-[11px] uppercase tracking-[0.14em] text-muted">
                    Back to checkout
                  </button>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function friendly(m?: string) {
  if (!m) return 'The payment wasn’t completed.'
  if (/cancel/i.test(m)) return 'The request was cancelled on your phone.'
  if (/timed? ?out|DS timeout/i.test(m)) return 'The prompt timed out before a PIN was entered.'
  if (/insufficient/i.test(m)) return 'Your M-Pesa balance wasn’t enough for this order.'
  return m
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] text-muted">
        {label}
      </label>
      {children}
      <AnimatePresence>
        {error && (
          <motion.span initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-xs text-accent-text">
            {error}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  )
}

function Spinner() {
  return <span className="inline-block h-4 w-4 animate-spin rounded-full border border-current border-t-transparent" aria-label="Loading" />
}
