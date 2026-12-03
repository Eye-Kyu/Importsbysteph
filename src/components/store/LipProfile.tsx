'use client'
import { motion } from 'motion/react'
import { FINISH_LABEL } from '@/lib/format'

const COVERAGE = ['Sheer wash', 'Light', 'Buildable', 'Rich', 'Full colour']

/** Finish, coverage and wear at a glance — plus ingredients and how to use. */
export function LipProfile({
  finish,
  coverage,
  wearTime,
  benefit,
}: {
  finish: string | null
  coverage: number | null
  wearTime: string | null
  benefit: string | null
}) {
  if (!finish && !coverage && !wearTime && !benefit) return null
  return (
    <div className="flex flex-col gap-5 rounded-2xl bg-soft p-5 md:p-6">
      {(finish || benefit) && (
        <div className="flex flex-wrap items-center gap-2">
          {finish && (
            <span className="rounded-full bg-accent px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] text-accent-ink">{FINISH_LABEL[finish] ?? finish}</span>
          )}
          {benefit?.split('·').map((b) => (
            <span key={b} className="rounded-full border border-line px-3 py-1.5 text-[11px] uppercase tracking-[0.14em]">
              {b.trim()}
            </span>
          ))}
        </div>
      )}
      {(coverage || wearTime) && (
        <div className="grid grid-cols-2 gap-6">
          {coverage ? <Meter label="Coverage" value={coverage} caption={COVERAGE[coverage - 1] ?? ''} /> : <span />}
          {wearTime && <Meter label="Wear" value={wearScore(wearTime)} caption={wearTime} />}
        </div>
      )}
    </div>
  )
}

/** “8 hours” → 5, “4–6 hours” → 4, “2 hours” → 2 … a rough dial, never shown as a number. */
function wearScore(t: string) {
  const n = Math.max(...(t.match(/\d+/g)?.map(Number) ?? [3]))
  return Math.max(1, Math.min(5, Math.round(n / 1.6)))
}

export function Meter({ label, value, caption }: { label: string; value: number; caption: string }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="eyebrow text-muted">{label}</span>
      <div className="flex gap-1" role="img" aria-label={`${label}: ${value} of 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <motion.span
            key={n}
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 * n }}
            className="h-1.5 flex-1 origin-left rounded-full"
            style={{ background: n <= value ? 'var(--accent)' : 'var(--line)' }}
          />
        ))}
      </div>
      <span className="text-[13px]">{caption}</span>
    </div>
  )
}
