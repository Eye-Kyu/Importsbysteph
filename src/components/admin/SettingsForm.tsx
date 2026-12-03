'use client'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { changePassword, saveSettings } from '@/app/admin/actions'
import { ActionNotice, Field, SubmitButton, useAction } from './ui'
import type { StoreSettings } from '@/lib/settings'

export function SettingsForm({ s }: { s: StoreSettings }) {
  const [state, action] = useAction(saveSettings)
  const [pw, pwAction] = useAction(changePassword)
  const [delivery, setDelivery] = useState(s.delivery.map((d) => ({ ...d, key: d.id })))
  const upd = (i: number, patch: Partial<(typeof delivery)[number]>) => setDelivery((x) => x.map((y, k) => (k === i ? { ...y, ...patch } : y)))
  const move = (i: number, by: number) =>
    setDelivery((x) => {
      const j = i + by
      if (j < 0 || j >= x.length) return x
      const out = [...x]
      ;[out[i], out[j]] = [out[j], out[i]]
      return out
    })
  return (
    <div className="flex flex-col gap-6">
      <form action={action} className="flex flex-col gap-6">
        <ActionNotice state={state} />
        <input type="hidden" name="delivery" value={JSON.stringify(delivery.map(({ key: _k, ...d }) => d))} />
        <section className="flex flex-col gap-4 border border-line bg-card p-5 md:p-6">
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-2xl">Delivery zones</h2>
            <p className="text-xs text-muted">Shown at checkout in this order. The pick-up option (no address needed) is the one called “pick-up point”; keep it so customers can collect for free.</p>
          </div>
          {delivery.map((d, i) => (
            <div key={d.key} className="grid gap-3 border-b border-line pb-4 md:grid-cols-[1fr_1.6fr_110px_auto] md:items-end">
              <Field label="Option"><input value={d.title} onChange={(e) => upd(i, { title: e.target.value })} placeholder="Zone F" className="field" /></Field>
              <Field label="Areas / description"><input value={d.sub} onChange={(e) => upd(i, { sub: e.target.value })} placeholder="Areas covered" className="field" /></Field>
              <Field label="Fee (KSh)"><input type="number" min={0} value={d.fee} onChange={(e) => upd(i, { fee: Number(e.target.value) })} className="field" /></Field>
              <div className="flex gap-1">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${d.title} up`} className="flex h-11 w-11 items-center justify-center text-muted hover:text-ink disabled:opacity-30"><ArrowUp size={16} /></button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === delivery.length - 1} aria-label={`Move ${d.title} down`} className="flex h-11 w-11 items-center justify-center text-muted hover:text-ink disabled:opacity-30"><ArrowDown size={16} /></button>
                <button type="button" onClick={() => setDelivery((x) => x.filter((_, k) => k !== i))} disabled={d.id === 'pickup'} aria-label={`Remove ${d.title}`} title={d.id === 'pickup' ? 'The pick-up option can be renamed but not removed' : undefined} className="flex h-11 w-11 items-center justify-center text-muted hover:text-accent-text disabled:opacity-30"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setDelivery((x) => [...x, { key: Math.random().toString(36).slice(2), id: '', title: '', sub: '', fee: 0 }])}
            className="flex min-h-11 items-center gap-2 self-start text-sm"
          >
            <Plus size={15} /> Add a delivery zone
          </button>
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Same-day cut-off (hour, 24h)"><input name="sameDayCutoffHour" type="number" min={8} max={22} defaultValue={s.sameDayCutoffHour} className="field" /></Field>
            <Field label="“Running low” at or below"><input name="lowStockThreshold" type="number" min={1} max={20} defaultValue={s.lowStockThreshold} className="field" /></Field>
          </div>
        </section>
        <section className="grid gap-4 border border-line bg-card p-5 md:grid-cols-2 md:p-6">
          <h2 className="font-display text-2xl md:col-span-2">Shop details</h2>
          <Field label="Announcement bar" className="md:col-span-2"><input name="announcement" defaultValue={s.announcement} className="field" /></Field>
          <Field label="Pick-up point address"><input name="boutiqueAddress" defaultValue={s.boutiqueAddress} className="field" /></Field>
          <Field label="Opening hours"><input name="openingHours" defaultValue={s.openingHours} className="field" /></Field>
          <Field label="Instagram handle"><input name="instagram" defaultValue={s.instagram} className="field" /></Field>
          <Field label="TikTok handle"><input name="tiktok" defaultValue={s.tiktok} className="field" /></Field>
        </section>
        <div className="flex justify-end"><SubmitButton>Save settings</SubmitButton></div>
      </form>

      <form action={pwAction} className="grid gap-4 border border-line bg-card p-5 md:grid-cols-3 md:items-end md:p-6">
        <ActionNotice state={pw} />
        <h2 className="font-display text-2xl md:col-span-3">Password</h2>
        <Field label="Current password"><input name="current" type="password" autoComplete="current-password" className="field" /></Field>
        <Field label="New password (10+ characters)"><input name="next" type="password" autoComplete="new-password" className="field" /></Field>
        <SubmitButton variant="line">Change password</SubmitButton>
      </form>
    </div>
  )
}
