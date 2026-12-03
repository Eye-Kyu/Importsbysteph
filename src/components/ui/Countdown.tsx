'use client'
import { useEffect, useState } from 'react'

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }
}
const pad = (n: number) => String(n).padStart(2, '0')

/** Live countdown. Digits roll when they change. */
export function Countdown({ to, className }: { to: string; className?: string }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const p = parts(new Date(to).getTime() - (now ?? new Date(to).getTime()))
  const cells = [
    ['Days', p.d],
    ['Hrs', p.h],
    ['Min', p.m],
    ['Sec', p.s],
  ] as const
  return (
    <div className={className} role="timer" aria-label={`${p.d} days ${p.h} hours ${p.m} minutes left`}>
      <div className="flex items-end gap-4 md:gap-6">
        {cells.map(([l, v]) => (
          <div key={l} className="flex flex-col gap-1">
            <span key={v} className="font-display text-3xl leading-none tabular-nums md:text-4xl" style={{ animation: 'fadeRoll .5s var(--ease-lux)' }}>
              {now === null ? '--' : pad(v)}
            </span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-muted">{l}</span>
          </div>
        ))}
      </div>
      <style>{`@keyframes fadeRoll{from{opacity:.2;transform:translateY(-30%)}to{opacity:1;transform:none}}`}</style>
    </div>
  )
}

/** "Order within 1 h 42 min for delivery today" — counts down to the same-day cut-off (Nairobi time). */
export function SameDayCutoff({ cutoffHour }: { cutoffHour: number }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])
  if (now === null) return <span>Same-day delivery across Nairobi.</span>
  const eat = new Date(now + 3 * 3600e3)
  const mins = cutoffHour * 60 - (eat.getUTCHours() * 60 + eat.getUTCMinutes())
  const sunday = eat.getUTCDay() === 0
  if (mins <= 0 || sunday)
    return (
      <span>
        Order now for <strong className="font-medium">next-day</strong> delivery in Nairobi.
      </span>
    )
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return (
    <span>
      Order within{' '}
      <strong className="font-medium">
        {h > 0 ? `${h} h ` : ''}
        {m} min
      </strong>{' '}
      for delivery in Nairobi <strong className="font-medium">today</strong>.
    </span>
  )
}
