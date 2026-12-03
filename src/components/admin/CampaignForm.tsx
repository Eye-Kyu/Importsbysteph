'use client'
import { useState } from 'react'
import { saveCampaign } from '@/app/admin/actions'
import { ActionNotice, Field, ImageField, ProductPicker, SubmitButton, Toggle, useAction, type PickItem } from './ui'
import type { Campaign } from '@/db/schema'

const CHANNELS = ['WhatsApp', 'Instagram', 'Email', 'SMS', 'TikTok']

/** datetime-local value in Nairobi time */
function local(d?: Date) {
  if (!d) return ''
  const e = new Date(d.getTime() + 3 * 3600e3)
  return e.toISOString().slice(0, 16)
}

export function CampaignForm({ c, all, looks, productIds }: { c?: Campaign; all: PickItem[]; looks: { id: string; title: string }[]; productIds: string[] }) {
  const [state, action] = useAction(saveCampaign)
  const [eyebrow, setEyebrow] = useState(c?.eyebrow ?? '')
  const [headline, setHeadline] = useState(c?.headline ?? '')
  const [sub, setSub] = useState(c?.subheadline ?? '')
  const [cta, setCta] = useState(c?.ctaLabel ?? 'Shop the drop')
  const now = new Date()

  return (
    <form
      action={(f) => {
        // Convert Nairobi local time inputs to ISO before sending
        for (const k of ['startsAt', 'endsAt']) {
          const v = String(f.get(k) ?? '')
          if (v) f.set(k, new Date(v + ':00+03:00').toISOString())
        }
        return action(f)
      }}
      className="flex flex-col gap-6"
    >
      {c && <input type="hidden" name="id" value={c.id} />}
      <ActionNotice state={state} />
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="flex flex-col gap-4 border border-line bg-card p-5 md:p-6">
          <h2 className="font-display text-2xl">Homepage hero</h2>
          <Field label="Internal name" hint="Only you see this"><input name="title" defaultValue={c?.title} className="field" /></Field>
          <Field label="Eyebrow"><input name="eyebrow" value={eyebrow} onChange={(e) => setEyebrow(e.target.value)} placeholder="The Lilac Drop · New shades" className="field" /></Field>
          <Field label="Headline" hint="The second half is set in italics"><input name="headline" required value={headline} onChange={(e) => setHeadline(e.target.value)} className="field" /></Field>
          <Field label="Supporting line"><textarea name="subheadline" rows={3} value={sub} onChange={(e) => setSub(e.target.value)} className="field h-auto py-3" /></Field>
          <Field label="Button text"><input name="ctaLabel" value={cta} onChange={(e) => setCta(e.target.value)} className="field" /></Field>
          <ImageField name="heroImage" defaultValue={c?.heroImage} label="Hero photo or MP4 film" />
        </section>

        <div className="flex flex-col gap-6">
          {/* Live preview */}
          <section className="overflow-hidden border border-line bg-bg">
            <span className="block border-b border-line px-4 py-2 text-[10px] uppercase tracking-[0.16em] text-muted">Live preview</span>
            <div className="flex flex-col gap-3 p-5">
              {eyebrow && <span className="eyebrow flex items-center gap-2 text-accent-text"><span className="h-px w-6 bg-accent" />{eyebrow}</span>}
              <span className="font-display text-4xl leading-[0.95]">{headline || 'Your headline'}</span>
              {sub && <span className="text-sm text-muted">{sub}</span>}
              <span className="btn btn-solid min-h-10 self-start px-5 text-[10px]">{cta}</span>
            </div>
          </section>
          <section className="flex flex-col gap-4 border border-line bg-card p-5 md:p-6">
            <h2 className="font-display text-2xl">Schedule</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <Field label="Goes live (Nairobi time)"><input type="datetime-local" name="startsAt" required defaultValue={local(c?.startsAt ?? now)} className="field" /></Field>
              <Field label="Ends"><input type="datetime-local" name="endsAt" required defaultValue={local(c?.endsAt ?? new Date(now.getTime() + 7 * 86400e3))} className="field" /></Field>
            </div>
            <Toggle name="published" defaultChecked={c?.published} label="Published" sub="Off = draft. On = goes live automatically at the start time." />
          </section>
        </div>
      </div>

      <section className="grid gap-6 border border-line bg-card p-5 md:grid-cols-2 md:p-6">
        <div className="flex flex-col">
          <h2 className="mb-2 font-display text-2xl">What customers see</h2>
          <Toggle name="showStockNudges" defaultChecked={c?.showStockNudges ?? true} label="“Only X left” nudges" sub="From real stock, only when it’s genuinely low" />
          <Toggle name="showCountdown" defaultChecked={c?.showCountdown ?? true} label="Drop countdown" sub="On the homepage hero" />
          <Toggle name="enableFullLook" defaultChecked={c?.enableFullLook ?? true} label="“Add the full look” button" sub="On the Shop-the-Look section" />
          <Field label="Glam List early access (hours)" hint="0 = none" className="mt-4">
            <input type="number" min={0} max={72} name="earlyAccessHours" defaultValue={c?.earlyAccessHours ?? 0} className="field" />
          </Field>
        </div>
        <div className="flex flex-col gap-5">
          <ProductPicker name="products" all={all} defaultValue={productIds} label="Products in this drop (shown first under “Just landed”)" />
          <Field label="Lookbook for Shop the Look">
            <select name="lookId" defaultValue={c?.lookId ?? ''} className="field">
              <option value="">Latest active look</option>
              {looks.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
            </select>
          </Field>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[13px] text-muted">Announce it on (your checklist)</legend>
            <div className="flex flex-wrap gap-2">
              {CHANNELS.map((ch) => (
                <label key={ch} className="cursor-pointer">
                  <input type="checkbox" name="channels" value={ch} defaultChecked={c?.channels.includes(ch)} className="peer sr-only" />
                  <span className="flex h-10 items-center border border-line px-4 text-sm transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-bg peer-focus-visible:outline peer-focus-visible:outline-1">{ch}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </section>

      <div className="sticky bottom-0 z-10 -mx-4 flex justify-end border-t border-line bg-soft/95 px-4 py-3 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:p-0">
        <SubmitButton variant="accent" className="w-full md:w-auto">{c ? 'Save campaign' : 'Create campaign'}</SubmitButton>
      </div>
    </form>
  )
}
