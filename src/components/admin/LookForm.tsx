'use client'
import { AnimatePresence, motion } from 'motion/react'
import { MousePointerClick, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { saveLook } from '@/app/admin/actions'
import { ActionNotice, Field, ImageField, SubmitButton, Toggle, useAction, type PickItem } from './ui'

type Spot = { key: string; productId: string; x: number; y: number }

/** Click the photo to drop a numbered point, then pick which product it is. Drag points to move them. */
export function LookForm({ look, all }: { look?: { id: string; title: string; slug: string; subtitle: string | null; image: string | null; active: boolean; hotspots: { productId: string; x: number; y: number }[] }; all: PickItem[] }) {
  const [state, action] = useAction(saveLook)
  const [spots, setSpots] = useState<Spot[]>(look?.hotspots.map((h, i) => ({ key: String(i), ...h })) ?? [])
  const [image, setImage] = useState(look?.image ?? '')
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<string | null>(null)

  function pos(e: React.PointerEvent) {
    const r = box.current!.getBoundingClientRect()
    return { x: Math.round(((e.clientX - r.left) / r.width) * 1000) / 10, y: Math.round(((e.clientY - r.top) / r.height) * 1000) / 10 }
  }

  return (
    <form action={action} className="flex flex-col gap-6">
      {look && <input type="hidden" name="id" value={look.id} />}
      <input type="hidden" name="spots" value={JSON.stringify(spots.filter((s) => s.productId).map(({ productId, x, y }) => ({ productId, x, y })))} />
      <ActionNotice state={state} />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="flex flex-col gap-3 border border-line bg-card p-5 md:p-6">
          <h2 className="flex items-center gap-2 font-display text-2xl"><MousePointerClick size={18} /> Place the pieces</h2>
          <p className="text-xs text-muted">Click the photo where each product is (liner, lipstick, gloss…). Drag a point to move it.</p>
          <div
            ref={box}
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).dataset.spot) return
              const p = pos(e)
              setSpots((s) => [...s, { key: Math.random().toString(36).slice(2), productId: '', ...p }])
            }}
            onPointerMove={(e) => {
              if (!drag.current) return
              const p = pos(e)
              setSpots((s) => s.map((x) => (x.key === drag.current ? { ...x, x: Math.max(0, Math.min(100, p.x)), y: Math.max(0, Math.min(100, p.y)) } : x)))
            }}
            onPointerUp={() => (drag.current = null)}
            className="relative aspect-[4/5] cursor-crosshair touch-none select-none bg-photo bg-cover bg-center"
            style={image ? { backgroundImage: `url(${image})` } : undefined}
          >
            {!image && <span className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-photo-ink">Upload the look photo on the right, then click here to add points</span>}
            <AnimatePresence>
              {spots.map((s, i) => (
                <motion.span
                  key={s.key}
                  data-spot="1"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                  onPointerDown={(e) => {
                    e.stopPropagation()
                    drag.current = s.key
                    ;(e.currentTarget.parentElement as HTMLElement).setPointerCapture(e.pointerId)
                  }}
                  className="absolute flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full border border-white bg-ink/70 text-sm text-white backdrop-blur active:cursor-grabbing"
                  style={{ left: `${s.x}%`, top: `${s.y}%` }}
                >
                  {i + 1}
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
        </section>
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-4 border border-line bg-card p-5 md:p-6">
            <Field label="Title" hint="Last word is set in italics — e.g. “Dinner at eight.”"><input name="title" required defaultValue={look?.title} className="field" /></Field>
            <Field label="Line under the title"><input name="subtitle" defaultValue={look?.subtitle ?? ''} className="field" /></Field>
            <Field label="URL slug"><input name="slug" defaultValue={look?.slug} className="field" /></Field>
            <Toggle name="active" defaultChecked={look?.active ?? true} label="Active" />
            <ImageField name="image" defaultValue={look?.image} label="Look photo" aspect="aspect-[16/10]" onChange={setImage} />
          </section>
          <section className="flex flex-col gap-3 border border-line bg-card p-5 md:p-6">
            <h2 className="font-display text-2xl">Points</h2>
            {spots.length === 0 && <p className="text-sm text-muted">No points yet.</p>}
            <ul className="flex flex-col gap-2">
              <AnimatePresence initial={false}>
                {spots.map((s, i) => (
                  <motion.li key={s.key} layout initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="flex items-center gap-2">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-sm text-bg">{i + 1}</span>
                    <select aria-label={`Product for point ${i + 1}`} value={s.productId} onChange={(e) => setSpots((x) => x.map((y) => (y.key === s.key ? { ...y, productId: e.target.value } : y)))} className="field h-11 flex-1 text-sm">
                      <option value="">Choose a product…</option>
                      {all.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                    <button type="button" onClick={() => setSpots((x) => x.filter((y) => y.key !== s.key))} aria-label={`Remove point ${i + 1}`} className="flex h-11 w-11 items-center justify-center text-muted hover:text-accent-text">
                      <X size={16} />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </section>
        </div>
      </div>
      <div className="flex justify-end">
        <SubmitButton className="w-full md:w-auto">{look ? 'Save look' : 'Create look'}</SubmitButton>
      </div>
    </form>
  )
}

