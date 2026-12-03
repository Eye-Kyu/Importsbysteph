'use client'
import { AnimatePresence, motion } from 'motion/react'
import { Plus, Trash2, Wand2 } from 'lucide-react'
import { useState } from 'react'
import { saveProduct } from '@/app/admin/actions'
import { ActionNotice, Field, GalleryField, ProductPicker, SubmitButton, Toggle, useAction, type PickItem } from './ui'
import type { Product, Variant } from '@/db/schema'

type Row = { key: string; id?: string; colour: string; colourHex: string; size: string; sku: string; stock: number; price: number | null }
const k = () => Math.random().toString(36).slice(2)

export function ProductForm({ product, all, pairings }: { product?: Product & { variants: Variant[] }; all: PickItem[]; pairings: string[] }) {
  const [state, action] = useAction(saveProduct)
  const [category, setCategory] = useState(product?.category ?? 'LIP_GLOSS')
  const [rows, setRows] = useState<Row[]>(
    product?.variants.sort((a, b) => a.sortOrder - b.sortOrder).map((v) => ({ key: v.id, id: v.id, colour: v.colour, colourHex: v.colourHex, size: v.size, sku: v.sku, stock: v.stock, price: v.price })) ?? [],
  )
  const [genColours, setGenColours] = useState('')
  const [genSizes, setGenSizes] = useState('Full size')

  function generate() {
    const cs = genColours.split(',').map((x) => x.trim()).filter(Boolean)
    const ss = genSizes.split(',').map((x) => x.trim()).filter(Boolean)
    const add: Row[] = []
    for (const c of cs.length ? cs : ['Default'])
      for (const sz of ss.length ? ss : ['One size'])
        if (!rows.find((r) => r.colour === c && r.size === sz)) add.push({ key: k(), colour: c, colourHex: '#C86FE6', size: sz, sku: '', stock: 0, price: null })
    setRows((r) => [...r, ...add])
  }
  const upd = (key: string, patch: Partial<Row>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)))

  return (
    <form action={action} className="flex flex-col gap-6">
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="variants" value={JSON.stringify(rows.map(({ key: _k, ...r }) => r))} />
      <ActionNotice state={state} />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="flex flex-col gap-4 border border-line bg-card p-5 md:p-6">
          <h2 className="font-display text-2xl">The product</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Name"><input name="name" required defaultValue={product?.name} className="field" /></Field>
            <Field label="Category">
              <select name="category" value={category} onChange={(e) => setCategory(e.target.value as typeof category)} className="field">
                <option value="LIPSTICK">Lipstick</option>
                <option value="LIP_GLOSS">Lip gloss</option>
                <option value="LIP_LINER">Lip liner</option>
                <option value="LIP_OIL">Lip oil</option>
                <option value="LIP_CARE">Lip care (scrubs, masks, balms)</option>
                <option value="BUNDLE">Bundle / set</option>
              </select>
            </Field>
            <Field label="Short line under the name" hint="e.g. Liquid matte · 4 ml"><input name="subtitle" defaultValue={product?.subtitle ?? ''} className="field" /></Field>
            <Field label="Badge" hint="New, Bestseller, Back in stock…"><input name="badge" defaultValue={product?.badge ?? ''} className="field" /></Field>
            <Field label="Price (KSh)" hint="Shades can override this, e.g. mini vs full size"><input name="price" type="number" min={1} required defaultValue={product?.price} className="field" /></Field>
            <Field label="URL slug" hint="Leave blank to create from the name"><input name="slug" defaultValue={product?.slug} className="field" /></Field>
          </div>
          <Field label="Description"><textarea name="description" rows={4} defaultValue={product?.description} className="field h-auto py-3" /></Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Details (one per line)" hint="Size, vegan, cruelty-free, what’s in the set…"><textarea name="details" rows={4} defaultValue={product?.details.join('\n')} className="field h-auto py-3" /></Field>
            <Field label="Swatch note" hint="Swatched on medium-deep skin, natural light"><input name="swatchNote" defaultValue={product?.swatchNote ?? ''} className="field" /></Field>
          </div>
        </section>
        <section className="flex flex-col gap-2 border border-line bg-card p-5 md:p-6">
          <h2 className="mb-2 font-display text-2xl">Visibility</h2>
          <Toggle name="active" defaultChecked={product?.active ?? true} label="Live on the store" sub="Turn off to hide without deleting" />
          <Toggle name="featured" defaultChecked={product?.featured} label="Featured" sub="Shown first in listings" />
          <div className="mt-4">
            <GalleryField name="images" defaultValue={product?.images ?? []} />
          </div>
        </section>
      </div>

      <section className="border border-line bg-card">
        <div className="grid gap-4 p-5 md:grid-cols-3 md:p-6">
          <div className="flex flex-col gap-1 md:col-span-3">
            <h2 className="font-display text-2xl">Lip profile</h2>
            <p className="text-xs text-muted">Shown on the product page. Finish also helps Lip Match pick the right product for each customer.</p>
          </div>
          <Field label="Finish">
            <select name="finish" defaultValue={product?.finish ?? ''} className="field">
              <option value="">Not set</option>
              <option value="matte">Matte</option>
              <option value="satin">Satin</option>
              <option value="gloss">High shine / gloss</option>
              <option value="shimmer">Shimmer</option>
              <option value="sheer">Sheer tint</option>
            </select>
          </Field>
          <Field label="Coverage (1–5)" hint="1 sheer · 5 full colour"><input name="coverage" type="number" min={1} max={5} defaultValue={product?.coverage ?? ''} className="field" /></Field>
          <Field label="Wear time"><input name="wearTime" defaultValue={product?.wearTime ?? ''} placeholder="Up to 8 hours" className="field" /></Field>
          <Field label="Benefit tagline" hint="Separate with · e.g. Hydrating · Non-sticky" className="md:col-span-3"><input name="benefit" defaultValue={product?.benefit ?? ''} className="field" /></Field>
          <Field label="Key ingredients" className="md:col-span-3 lg:col-span-1"><textarea name="ingredients" rows={3} defaultValue={product?.ingredients ?? ''} className="field h-auto py-3" /></Field>
          <Field label="How to wear it" className="md:col-span-3 lg:col-span-2"><textarea name="howToUse" rows={3} defaultValue={product?.howToUse ?? ''} className="field h-auto py-3" /></Field>
        </div>
      </section>

      <section className="flex flex-col gap-4 border border-line bg-card p-5 md:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-2xl">Shades & stock</h2>
          <p className="text-xs text-muted">One row per shade. Pick the swatch colour carefully — it shows on the store and Lip Match uses it to recommend shades. Stock drops automatically when an order is paid.</p>
        </div>
        <div className="flex flex-col gap-3 bg-soft p-4 md:flex-row md:items-end">
          <Field label="Shades (comma separated)" className="flex-1"><input value={genColours} onChange={(e) => setGenColours(e.target.value)} placeholder="Nairobi Nude, Lilac Dream, Cherry Pop" className="field h-11" /></Field>
          <Field label="Sizes" className="flex-1"><input value={genSizes} onChange={(e) => setGenSizes(e.target.value)} placeholder="Full size" className="field h-11" /></Field>
          <button type="button" onClick={generate} className="btn btn-line min-h-11 shrink-0"><Wand2 size={15} /> Generate rows</button>
        </div>

        <div className="hidden grid-cols-[44px_1.2fr_0.8fr_1fr_90px_110px_44px] gap-2 px-1 text-[11px] uppercase tracking-[0.12em] text-muted md:grid">
          <span>Swatch</span><span>Shade</span><span>Size</span><span>SKU</span><span>Stock</span><span>Price</span><span />
        </div>
        <ul className="flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {rows.map((r) => (
              <motion.li
                key={r.key}
                layout
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 30, transition: { duration: 0.2 } }}
                className="grid grid-cols-[44px_1fr_1fr_44px] gap-2 border-b border-line pb-3 md:grid-cols-[44px_1.2fr_0.8fr_1fr_90px_110px_44px] md:border-0 md:pb-0"
              >
                <input type="color" aria-label="Shade swatch" value={r.colourHex} onChange={(e) => upd(r.key, { colourHex: e.target.value })} className="h-11 w-11 cursor-pointer border border-line bg-transparent p-1" />
                <input aria-label="Shade name" value={r.colour} onChange={(e) => upd(r.key, { colour: e.target.value })} className="field h-11 text-sm" />
                <input aria-label="Size" value={r.size} onChange={(e) => upd(r.key, { size: e.target.value })} className="field h-11 text-sm" />
                <button type="button" onClick={() => setRows((x) => x.filter((y) => y.key !== r.key))} aria-label="Remove row" className="flex h-11 w-11 items-center justify-center text-muted hover:text-accent-text md:order-last">
                  <Trash2 size={16} />
                </button>
                <input aria-label="SKU" value={r.sku} onChange={(e) => upd(r.key, { sku: e.target.value })} placeholder="Auto" className="field col-span-2 h-11 text-sm md:col-span-1" />
                <input aria-label="Stock" type="number" min={0} value={r.stock} onChange={(e) => upd(r.key, { stock: Number(e.target.value) })} className={`field h-11 text-sm ${r.stock <= 2 ? 'text-accent-text' : ''}`} />
                <input aria-label="Price override" type="number" min={0} value={r.price ?? ''} onChange={(e) => upd(r.key, { price: e.target.value ? Number(e.target.value) : null })} placeholder="Same" className="field h-11 text-sm" />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <button type="button" onClick={() => setRows((r) => [...r, { key: k(), colour: r.at(-1)?.colour ?? '', colourHex: r.at(-1)?.colourHex ?? '#C86FE6', size: r.at(-1)?.size ?? 'Full size', sku: '', stock: 0, price: null }])} className="flex min-h-11 items-center gap-2 self-start text-sm">
          <Plus size={15} /> Add a row
        </button>
      </section>

      <section className="border border-line bg-card p-5 md:p-6">
        <h2 className="mb-1 font-display text-2xl">Better together</h2>
        <p className="mb-4 text-xs text-muted">Products suggested on this product’s page, e.g. the liner that goes with a gloss.</p>
        <ProductPicker name="pairings" all={all.filter((p) => p.id !== product?.id)} defaultValue={pairings} label="Pairs well with" />
      </section>

      <div className="sticky bottom-0 z-10 -mx-4 flex justify-end gap-3 border-t border-line bg-soft/95 px-4 py-3 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:p-0">
        <SubmitButton className="w-full md:w-auto">{product ? 'Save changes' : 'Create product'}</SubmitButton>
      </div>
    </form>
  )
}
