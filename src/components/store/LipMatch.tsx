'use client'
import { AnimatePresence, motion } from 'motion/react'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { flyToBag } from '@/components/ui/fly'
import { FINISH_LABEL, ksh } from '@/lib/format'
import type { CardProduct } from '@/lib/queries'
import { closest, scoreShade, wantedFamilies, type Depth, type FinishPick } from '@/lib/shade'
import { useCart } from '@/store/cart'
import { useToast } from '@/store/toast'

type Vibe = 'natural' | 'soft' | 'bold'
type Answers = { depth?: Depth; vibe?: Vibe; finish?: FinishPick }

const QUESTIONS = [
  {
    key: 'depth',
    q: 'First, your skin tone.',
    o: [
      { title: 'Fair to light', sub: 'Porcelain, ivory, light beige', v: 'fair', swatch: '#F1D3BE' },
      { title: 'Medium to tan', sub: 'Honey, caramel, golden', v: 'medium', swatch: '#C08A5F' },
      { title: 'Deep to rich', sub: 'Mocha, espresso, ebony', v: 'deep', swatch: '#6B4128' },
    ],
  },
  {
    key: 'vibe',
    q: 'What’s the lip vibe?',
    o: [
      { title: 'Natural', sub: 'Your lips, but better', v: 'natural', swatch: '#B77A62' },
      { title: 'Soft glam', sub: 'Rosy, flirty, date-night ready', v: 'soft', swatch: '#D77A9C' },
      { title: 'Bold', sub: 'Red carpet, look-at-me', v: 'bold', swatch: '#9E1B32' },
    ],
  },
  {
    key: 'finish',
    q: 'And the finish?',
    o: [
      { title: 'Matte', sub: 'Velvet, stays put all day', v: 'matte', swatch: '#8A4A52' },
      { title: 'Glossy', sub: 'Glass shine, juicy lips', v: 'glossy', swatch: '#E2A9F1' },
      { title: 'Satin', sub: 'Creamy colour, comfy wear', v: 'satin', swatch: '#C26A7A' },
    ],
  },
] as const

type Match = { product: CardProduct; shade: CardProduct['options'][number]; liner?: { product: CardProduct; shade: CardProduct['options'][number] } }

function findMatch(products: CardProduct[], a: Required<Answers>): Match | null {
  const families = wantedFamilies(a.vibe, a.depth)
  let best: { product: CardProduct; shade: CardProduct['options'][number]; score: number } | null = null
  for (const p of products) {
    if (p.category === 'LIP_LINER') continue
    for (const o of p.options) {
      const score = scoreShade({ hex: o.colourHex, stock: o.stock, finish: p.finish, families, depth: a.depth, finishPick: a.finish })
      if (!best || score > best.score) best = { product: p, shade: o, score }
    }
  }
  if (!best || best.score === -Infinity) return null
  const liners = products.filter((p) => p.category === 'LIP_LINER')
  let liner: Match['liner']
  for (const l of liners) {
    const shade = closest(best.shade.colourHex, l.options.filter((o) => o.stock > 0))
    if (shade) {
      liner = { product: l, shade }
      break
    }
  }
  return { product: best.product, shade: best.shade, liner }
}

export function LipMatch({ products }: { products: CardProduct[] }) {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Answers>({})
  const add = useCart((s) => s.add)
  const push = useToast((s) => s.push)
  const btn = useRef<HTMLButtonElement>(null)
  const done = step >= QUESTIONS.length
  const match = done ? findMatch(products, answers as Required<Answers>) : null

  function addOne(m: { product: CardProduct; shade: CardProduct['options'][number] }) {
    add({ variantId: m.shade.id, productId: m.product.id, slug: m.product.slug, name: m.product.name, colour: m.shade.colour, size: m.shade.size, price: m.shade.price, image: m.product.image })
  }
  function addMatch(withLiner: boolean) {
    if (!match) return
    addOne(match)
    if (withLiner && match.liner) addOne(match.liner)
    flyToBag(btn.current, match.product.image)
    push({
      title: withLiner && match.liner ? 'Your lip combo is in the bag' : 'Your shade is in the bag',
      body: `${match.product.name} · ${match.shade.colour}${withLiner && match.liner ? ` + ${match.liner.shade.colour} liner` : ''}`,
      href: '/checkout',
    })
  }

  return (
    <section id="finder" className="scroll-mt-24 bg-soft py-20 md:py-28">
      <div className="container-lux mx-auto flex max-w-4xl flex-col items-center gap-10 text-center">
        <span className="eyebrow text-accent-text">Lip Match · {done ? 'Your match' : `Question ${step + 1} of ${QUESTIONS.length}`}</span>
        <AnimatePresence mode="wait">
          {!done ? (
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.45 }}
              className="flex w-full flex-col items-center gap-10"
            >
              <h2 className="font-display text-[clamp(34px,6vw,52px)] leading-[1.05]">{QUESTIONS[step].q}</h2>
              <div className="grid w-full gap-3 sm:grid-cols-3 md:gap-4">
                {QUESTIONS[step].o.map((o, i) => (
                  <motion.button
                    key={o.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 * i }}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setAnswers((a) => ({ ...a, [QUESTIONS[step].key]: o.v }))
                      setStep((s) => s + 1)
                    }}
                    className="flex min-h-32 flex-col justify-end gap-2 rounded-2xl border border-line bg-bg p-5 text-left transition-colors duration-300 hover:border-accent md:min-h-40 md:p-6"
                  >
                    <span className="mb-auto h-10 w-10 rounded-full border border-line" style={{ background: o.swatch }} aria-hidden="true" />
                    <span className="font-display text-xl md:text-2xl">{o.title}</span>
                    <span className="text-[13px] leading-snug text-muted">{o.sub}</span>
                  </motion.button>
                ))}
              </div>
              <div className="flex gap-2" aria-hidden="true">
                {QUESTIONS.map((_, i) => (
                  <motion.span key={i} animate={{ backgroundColor: i <= step ? 'var(--accent)' : 'var(--line)' }} className="h-1 w-8 rounded-full" />
                ))}
              </div>
            </motion.div>
          ) : match ? (
            <motion.div key="result" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-6">
              <motion.span
                initial={{ scale: 0, rotate: -30 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 14 }}
                className="h-24 w-24 rounded-full border-4 border-bg shadow-[0_18px_40px_-14px_rgba(0,0,0,.45)] md:h-28 md:w-28"
                style={{ background: match.shade.colourHex }}
                aria-hidden="true"
              />
              <span className="text-sm text-muted">Your lip match is</span>
              <h2 className="font-display text-[clamp(44px,9vw,80px)] leading-none">
                <em>{match.shade.colour}</em>
              </h2>
              <p className="max-w-lg leading-relaxed text-muted">
                {match.product.name}
                {match.product.finish ? ` · ${FINISH_LABEL[match.product.finish] ?? match.product.finish}` : ''}
                {match.liner ? (
                  <>
                    {' '}— line it with <strong className="font-medium text-ink">{match.liner.shade.colour}</strong> {match.liner.product.name} for the full look.
                  </>
                ) : null}
              </p>
              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                {match.liner ? (
                  <button ref={btn} onClick={() => addMatch(true)} className="btn btn-accent">
                    Add the combo — {ksh(match.shade.price + match.liner.shade.price)}
                  </button>
                ) : null}
                <button ref={match.liner ? undefined : btn} onClick={() => addMatch(false)} className={match.liner ? 'btn btn-line' : 'btn btn-accent'}>
                  Add {match.shade.colour} — {ksh(match.shade.price)}
                </button>
                <Link href={`/product/${match.product.slug}`} className="btn btn-line">
                  See all shades
                </Link>
              </div>
              <button
                onClick={() => {
                  setStep(0)
                  setAnswers({})
                }}
                className="link-underline min-h-11 text-[11px] uppercase tracking-[0.16em] text-muted"
              >
                Start again
              </button>
            </motion.div>
          ) : (
            <motion.div key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-5">
              <h2 className="font-display text-4xl">We’re restocking your shades.</h2>
              <p className="max-w-md text-muted">Message Steph on WhatsApp and she’ll pick a match from what’s landing next.</p>
              <button onClick={() => { setStep(0); setAnswers({}) }} className="btn btn-line">Start again</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}
