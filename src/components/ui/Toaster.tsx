'use client'
import { AnimatePresence, motion } from 'motion/react'
import Link from 'next/link'
import { X } from 'lucide-react'
import { useToast } from '@/store/toast'

export function Toaster() {
  const { toasts, dismiss } = useToast()
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[90] flex flex-col items-center gap-2 px-4 md:bottom-auto md:left-auto md:right-6 md:top-24 md:items-end">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, transition: { duration: 0.25 } }}
            className="pointer-events-auto flex w-full max-w-sm items-center gap-4 border border-line bg-bg p-3 pr-2 shadow-[0_20px_50px_-20px_rgba(0,0,0,.35)]"
          >
            <span className="h-14 w-11 shrink-0 bg-photo bg-cover bg-center" style={t.image ? { backgroundImage: `url(${t.image})` } : undefined} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-display text-lg leading-tight">{t.title}</span>
              {t.body && <span className="truncate text-xs text-muted">{t.body}</span>}
              {t.href && (
                <Link href={t.href} className="link-underline mt-1 self-start text-[11px] uppercase tracking-[0.16em]">
                  View bag
                </Link>
              )}
            </div>
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="flex h-11 w-11 items-center justify-center text-muted hover:text-ink">
              <X size={16} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
