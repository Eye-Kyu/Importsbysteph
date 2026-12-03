'use client'
import { motion } from 'motion/react'
import { useRef, useState } from 'react'
import clsx from 'clsx'
import { Media } from '@/components/ui/Media'

/** Swipeable on phones (with progress dots); a two-column editorial grid from tablet up. */
const PLACEHOLDER: Record<string, string[]> = {
  BUNDLE: ['The whole set flat-lay on white', 'Each piece swatched on the arm', 'Wearing the combo — lips close-up'],
  LIP_CARE: ['Jar or tube on white, 3/4 angle', 'Texture close-up', 'Before & after — soft, smooth lips'],
  DEFAULT: ['Product on white, 3/4 angle', 'Every shade swatched on light, medium and deep skin', 'On the lips — close-up'],
}

export function ProductGallery({ images, name, swatchNote, category }: { images: string[]; name: string; swatchNote: string | null; category: string }) {
  const shots: { src: string | null; label: string }[] = images.length
    ? images.map((src) => ({ src, label: name }))
    : (PLACEHOLDER[category] ?? PLACEHOLDER.DEFAULT).map((label) => ({ src: null, label }))
  const [i, setI] = useState(0)
  const track = useRef<HTMLDivElement>(null)

  return (
    <div className="relative" data-fly-main>
      {/* Phone: swipe track */}
      <div
        ref={track}
        onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="no-scrollbar -mx-5 flex snap-x snap-mandatory overflow-x-auto md:hidden"
      >
        {shots.map((s, k) => (
          <Media key={k} src={s.src} alt={`${name} — image ${k + 1}`} label={s.label} className="aspect-[3/4] w-full shrink-0 snap-center" priority={k === 0} sizes="100vw" zoom={false} />
        ))}
      </div>
      <div className="mt-3 flex justify-center gap-1.5 md:hidden" aria-hidden="true">
        {shots.map((_, k) => (
          <motion.span key={k} animate={{ width: k === i ? 24 : 6, opacity: k === i ? 1 : 0.4 }} className="h-[3px] rounded-full bg-ink" />
        ))}
      </div>

      {/* Tablet & desktop: editorial grid */}
      <div className="hidden grid-cols-2 gap-3 md:grid">
        {shots.map((s, k) => (
          <motion.div
            key={k}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: k * 0.1 }}
            className={clsx('zoom-host relative', k === 0 && 'col-span-2')}
            data-cursor="Zoom"
          >
            <Media src={s.src} alt={`${name} — image ${k + 1}`} label={s.label} className={k === 0 ? 'aspect-[4/5] lg:aspect-[5/6]' : 'aspect-[3/4]'} priority={k === 0} sizes="(min-width:1024px) 40vw, 60vw" />
            {k === 0 && swatchNote && <span className="absolute bottom-4 left-4 rounded-full bg-bg px-3 py-2 text-[11px] tracking-[0.1em]">{swatchNote}</span>}
          </motion.div>
        ))}
      </div>
      {swatchNote && <p className="mt-2 text-center text-xs text-muted md:hidden">{swatchNote}</p>}
    </div>
  )
}
