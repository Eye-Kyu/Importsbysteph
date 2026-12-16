'use client'
import { useState } from 'react'
import { useFormStatus } from 'react-dom'
import { Check, Loader2 } from 'lucide-react'
import clsx from 'clsx'
import { quickStock } from '@/app/admin/actions'
import { ActionNotice, useAction } from './ui'

type V = { id: string; colour: string; colourHex: string; size: string; stock: number }

/** Inline stock editor for the Products list: one number per shade · size. */
export function StockEditor({ variants, lowAt }: { variants: V[]; lowAt: number }) {
  const [open, setOpen] = useState(false)
  if (!variants.length) return <span className="text-xs text-muted">No shades yet</span>
  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="link-underline self-start text-xs uppercase tracking-[0.12em] text-muted">
        {open ? 'Close stock' : `Edit stock (${variants.length})`}
      </button>
      {open && (
        <ul className="flex flex-col gap-1.5">
          {variants.map((v) => (
            <StockRow key={v.id} v={v} lowAt={lowAt} />
          ))}
        </ul>
      )}
    </div>
  )
}

function StockRow({ v, lowAt }: { v: V; lowAt: number }) {
  const [state, action] = useAction(quickStock)
  const [value, setValue] = useState(String(v.stock))
  const low = Number(value) <= lowAt
  return (
    <li>
      <form action={action} className="flex items-center gap-2 text-sm">
        <input type="hidden" name="variantId" value={v.id} />
        <span className="h-4 w-4 shrink-0 rounded-full border border-line" style={{ background: v.colourHex }} />
        <span className="min-w-0 flex-1 truncate">
          {v.colour} <span className="text-muted">· {v.size}</span>
        </span>
        <input
          name="stock"
          type="number"
          min={0}
          step={1}
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label={`Stock for ${v.colour} ${v.size}`}
          className={clsx('field h-9 w-20 text-sm tabular-nums', low && 'text-accent-text')}
        />
        <SaveButton />
      </form>
      <ActionNotice state={state} />
    </li>
  )
}

function SaveButton() {
  const { pending } = useFormStatus()
  return (
    <button disabled={pending} aria-label="Save stock" className="btn btn-line h-9 min-h-9 w-9 shrink-0 p-0">
      {pending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
    </button>
  )
}
