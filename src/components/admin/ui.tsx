'use client'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ImagePlus, Loader2, Search, X, GripVertical } from 'lucide-react'
import { useActionState, useEffect, useRef, useState } from 'react'
import { useFormStatus } from 'react-dom'
import clsx from 'clsx'
import { uploadFile, type ActionState } from '@/app/admin/actions'
import { isVideoUrl } from '@/lib/format'

export function SubmitButton({ children, className, variant = 'solid' }: { children: React.ReactNode; className?: string; variant?: 'solid' | 'accent' | 'line' }) {
  const { pending } = useFormStatus()
  return (
    <button disabled={pending} className={clsx('btn min-h-12', variant === 'solid' ? 'btn-solid' : variant === 'accent' ? 'btn-accent' : 'btn-line', className)}>
      {pending ? <Loader2 size={16} className="animate-spin" /> : children}
    </button>
  )
}

/** Toast-like confirmation that slides in when a server action returns. */
export function ActionNotice({ state }: { state: ActionState }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (!state) return
    setShow(true)
    const t = setTimeout(() => setShow(false), 3500)
    return () => clearTimeout(t)
  }, [state])
  return (
    <AnimatePresence>
      {show && state && (state.error || state.message) && (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className={clsx(
            'fixed bottom-5 left-1/2 z-[95] flex -translate-x-1/2 items-center gap-3 px-5 py-3.5 text-sm shadow-xl',
            state.error ? 'bg-accent text-accent-ink' : 'bg-ink text-bg',
          )}
        >
          {state.error ? <X size={16} /> : <Check size={16} />}
          {state.error ?? state.message}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function useAction(action: (s: ActionState, f: FormData) => Promise<ActionState>) {
  return useActionState(action, undefined)
}

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={clsx('flex flex-col gap-1.5', className)}>
      <span className="text-[13px] text-muted">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted/80">{hint}</span>}
    </label>
  )
}

/** Accessible switch backed by a hidden checkbox so it posts with the form. */
export function Toggle({ name, defaultChecked, label, sub }: { name: string; defaultChecked?: boolean; label: string; sub?: string }) {
  const [on, setOn] = useState(!!defaultChecked)
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-4 border-b border-line py-3">
      <input type="checkbox" name={name} checked={on} onChange={(e) => setOn(e.target.checked)} className="peer sr-only" />
      <span className="flex flex-1 flex-col gap-0.5">
        <span className="text-sm">{label}</span>
        {sub && <span className="text-xs text-muted">{sub}</span>}
      </span>
      <span className={clsx('relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300 peer-focus-visible:outline peer-focus-visible:outline-1', on ? 'bg-accent' : 'bg-line')}>
        <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 32 }} className={clsx('absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white shadow', on ? 'right-[3px]' : 'left-[3px]')} />
      </span>
    </label>
  )
}

/** Upload with drag & drop, or paste a URL. Value is posted under `name`. */
export function ImageField({
  name,
  defaultValue,
  label = 'Image',
  aspect = 'aspect-[16/9]',
  onChange,
}: {
  name: string
  defaultValue?: string | null
  label?: string
  aspect?: string
  onChange?: (url: string) => void
}) {
  const [url, setUrl] = useState(defaultValue ?? '')
  useEffect(() => {
    onChange?.(url)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url])
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState(false)
  const [err, setErr] = useState('')
  const input = useRef<HTMLInputElement>(null)

  async function upload(file: File) {
    setBusy(true)
    setErr('')
    const fd = new FormData()
    fd.append('file', file)
    const r = await uploadFile(fd)
    setBusy(false)
    if (r.url) setUrl(r.url)
    else setErr(r.error ?? 'Upload failed')
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] text-muted">{label}</span>
      <input type="hidden" name={name} value={url} />
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDrag(true)
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDrag(false)
          const f = e.dataTransfer.files[0]
          if (f) upload(f)
        }}
        onClick={() => input.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}
        className={clsx(
          'relative flex cursor-pointer items-center justify-center overflow-hidden border border-dashed bg-cover bg-center text-sm text-muted transition-colors',
          aspect,
          drag ? 'border-accent bg-soft' : 'border-line hover:border-muted',
        )}
        style={url && !isVideoUrl(url) ? { backgroundImage: `url(${url})` } : undefined}
      >
        {busy ? (
          <Loader2 className="animate-spin" />
        ) : !url ? (
          <span className="flex flex-col items-center gap-2 p-4 text-center">
            <ImagePlus size={22} strokeWidth={1.3} /> Drop a photo here or click to upload
          </span>
        ) : isVideoUrl(url) ? (
          <video src={url} muted autoPlay loop playsInline className="absolute inset-0 h-full w-full object-cover" />
        ) : null}
        {url && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setUrl('')
            }}
            aria-label="Remove image"
            className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-bg/90"
          >
            <X size={14} />
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*,video/mp4" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="…or paste an image URL" className="field h-10 text-xs" />
      {err && <span className="text-xs text-accent-text">{err}</span>}
    </div>
  )
}

/** Several images, reorderable — first one is the cover. */
export function GalleryField({ name, defaultValue, hint }: { name: string; defaultValue: string[]; hint?: string }) {
  const [imgs, setImgs] = useState<string[]>(defaultValue)
  const [busy, setBusy] = useState(false)
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const input = useRef<HTMLInputElement>(null)
  async function upload(files: FileList) {
    setBusy(true)
    const out: string[] = []
    for (const f of Array.from(files)) {
      const fd = new FormData()
      fd.append('file', f)
      const r = await uploadFile(fd)
      if (r.url) out.push(r.url)
    }
    setImgs((x) => [...x, ...out])
    setBusy(false)
  }
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] text-muted">{hint ?? 'Photos — drag to reorder. The first is the cover; the second shows on hover.'}</span>
      <input type="hidden" name={name} value={JSON.stringify(imgs)} />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
        {imgs.map((u, i) => (
          <motion.div
            layout
            key={u}
            draggable
            onDragStart={() => setDragIdx(i)}
            onDragOver={(e) => {
              e.preventDefault()
              if (dragIdx === null || dragIdx === i) return
              setImgs((x) => {
                const c = [...x]
                const [m] = c.splice(dragIdx, 1)
                c.splice(i, 0, m)
                return c
              })
              setDragIdx(i)
            }}
            onDragEnd={() => setDragIdx(null)}
            className="group relative aspect-[3/4] cursor-grab bg-photo bg-cover bg-center"
            style={{ backgroundImage: `url(${u})` }}
          >
            {i === 0 && <span className="absolute left-1 top-1 bg-bg px-1.5 py-0.5 text-[10px] uppercase tracking-widest">Cover</span>}
            <GripVertical size={14} className="absolute bottom-1 left-1 text-white opacity-0 drop-shadow group-hover:opacity-100" />
            <button type="button" onClick={() => setImgs((x) => x.filter((_, k) => k !== i))} aria-label="Remove photo" className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-bg/90">
              <X size={13} />
            </button>
          </motion.div>
        ))}
        <button type="button" onClick={() => input.current?.click()} className="flex aspect-[3/4] flex-col items-center justify-center gap-1 border border-dashed border-line text-xs text-muted hover:border-muted">
          {busy ? <Loader2 className="animate-spin" size={18} /> : <ImagePlus size={18} strokeWidth={1.3} />}
          Add
        </button>
      </div>
      <input ref={input} type="file" multiple accept="image/*" className="hidden" onChange={(e) => e.target.files && upload(e.target.files)} />
    </div>
  )
}

export type PickItem = { id: string; name: string; category?: string | null }

/** Searchable multi-select; order of selection is kept. */
export function ProductPicker({ name, all, defaultValue, label }: { name: string; all: PickItem[]; defaultValue: string[]; label: string }) {
  const [sel, setSel] = useState<string[]>(defaultValue)
  const [q, setQ] = useState('')
  const matches = all.filter((p) => !sel.includes(p.id) && p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 8)
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] text-muted">{label}</span>
      <input type="hidden" name={name} value={JSON.stringify(sel)} />
      <div className="flex flex-wrap gap-2">
        <AnimatePresence>
          {sel.map((id) => {
            const p = all.find((x) => x.id === id)
            return (
              <motion.span key={id} layout initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="flex h-9 items-center gap-1 border border-ink pl-3 text-sm">
                {p?.name ?? 'Removed product'}
                <button type="button" onClick={() => setSel((x) => x.filter((y) => y !== id))} aria-label={`Remove ${p?.name}`} className="flex h-9 w-9 items-center justify-center">
                  <X size={13} />
                </button>
              </motion.span>
            )
          })}
        </AnimatePresence>
      </div>
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products to add" className="field h-11 pl-9 text-sm" />
      </div>
      {q && (
        <ul className="border border-line">
          {matches.length === 0 && <li className="px-3 py-2.5 text-sm text-muted">No matches</li>}
          {matches.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  setSel((x) => [...x, p.id])
                  setQ('')
                }}
                className="flex min-h-11 w-full items-center justify-between px-3 text-left text-sm hover:bg-soft"
              >
                {p.name} <span className="text-xs text-muted">{p.category ?? null}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    PENDING_PAYMENT: 'bg-soft text-muted',
    PAID: 'bg-accent text-accent-ink',
    PROCESSING: 'bg-[#f1e4d0] text-[#6b4a12]',
    DISPATCHED: 'bg-[#dfe7f1] text-[#203a5c]',
    DELIVERED: 'bg-[#dfeedd] text-[#1f4a22]',
    FAILED: 'bg-soft text-muted line-through',
    CANCELLED: 'bg-soft text-muted line-through',
    LIVE: 'bg-accent text-accent-ink',
    SCHEDULED: 'bg-[#f1e4d0] text-[#6b4a12]',
    DRAFT: 'bg-soft text-muted',
    ENDED: 'bg-soft text-muted',
  }
  return <span className={clsx('inline-flex h-7 items-center whitespace-nowrap px-2.5 text-[10px] uppercase tracking-[0.12em]', map[status] ?? 'bg-soft')}>{status.replace('_', ' ').toLowerCase()}</span>
}

/** Delete button whose server action can refuse (e.g. “still has products”) and say why. */
export function DeleteForm({
  action,
  id,
  label = 'Delete',
  confirmText,
  fields,
  className,
}: {
  action: (s: ActionState, f: FormData) => Promise<ActionState>
  id?: string
  label?: React.ReactNode
  /** Asked in a browser confirm() before the action runs. */
  confirmText?: string
  /** Extra hidden fields to post. */
  fields?: Record<string, string>
  className?: string
}) {
  const [state, run] = useAction(action)
  return (
    <form
      action={run}
      onSubmit={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault()
      }}
    >
      {id && <input type="hidden" name="id" value={id} />}
      {fields && Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <ActionNotice state={state} />
      <DeleteButton className={className}>{label}</DeleteButton>
    </form>
  )
}

function DeleteButton({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus()
  return (
    <button disabled={pending} className={clsx('btn min-h-11 text-muted hover:text-accent-text', className)}>
      {pending ? <Loader2 size={16} className="animate-spin" /> : children}
    </button>
  )
}
