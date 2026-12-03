'use client'
import { addReview } from '@/app/admin/actions'
import { ActionNotice, Field, SubmitButton, useAction } from './ui'

export function ReviewForm({ products }: { products: { id: string; name: string }[] }) {
  const [state, action] = useAction(addReview)
  return (
    <form action={action} className="grid gap-4 border border-line bg-card p-5 md:grid-cols-2 md:p-6">
      <ActionNotice state={state} />
      <h2 className="font-display text-2xl md:col-span-2">Add a customer review</h2>
      <p className="-mt-2 text-xs text-muted md:col-span-2">Only add words a real customer sent you (WhatsApp, Instagram, TikTok) — with their permission.</p>
      <Field label="Product">
        <select name="productId" required className="field">
          <option value="">Choose…</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </Field>
      <Field label="Customer’s first name"><input name="name" required className="field" /></Field>
      <Field label="Their skin tone (optional)">
        <select name="skinTone" className="field" defaultValue="">
          <option value="">Not said</option>
          <option>Fair</option>
          <option>Light</option>
          <option>Medium</option>
          <option>Tan</option>
          <option>Deep</option>
          <option>Rich</option>
        </select>
      </Field>
      <Field label="Shade compared with the photos">
        <select name="shadeMatch" className="field" defaultValue="">
          <option value="">Not said</option>
          <option value="1">Lighter than pictured</option>
          <option value="2">True to the photos</option>
          <option value="3">Deeper than pictured</option>
        </select>
      </Field>
      <Field label="What they said" className="md:col-span-2"><textarea name="body" required rows={3} className="field h-auto py-3" /></Field>
      <div className="md:col-span-2"><SubmitButton>Publish review</SubmitButton></div>
    </form>
  )
}
