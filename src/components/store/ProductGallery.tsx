'use client'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import clsx from 'clsx'
import { Media } from '@/components/ui/Media'
import { useShadePreview } from '@/store/shade'

/** Swipeable on phones (with progress dots); a two-column editorial grid from tablet up. */
const PLACEHOLDER: Record<string, string[]> = {
  bundle: ['The whole set flat-lay on white', 'Each piece swatched on the arm', 'Wearing the combo — lips close-up'],
  care: ['Jar or tube on white, 3/4 angle', 'Texture close-up', 'Before & after — soft, smooth lips'],
  DEFAULT: ['Product on white, 3/4 angle', 'Every shade swatched on light, medium and deep skin', 'On the lips — close-up'],
}

const EASE = [0.22, 1, 0.36, 1] as const

/** The main photo. When a shade is hovered or picked, its photo melts in over the old one. */
function Hero({
  src,
  label,
  alt,
  className,
  sizes,
  zoom,
  preload,
}: {
  src: string | null
  label: string
  alt: string
  className: string
  sizes: string
  zoom?: boolean
  preload: string[]
}) {
  const reduce = useReducedMotion()
  return (
    <div className={clsx('relative overflow-hidden bg-photo', className)}>
      <AnimatePresence initial={false}>
        <motion.div
          key={src ?? 'placeholder'}
          className="absolute inset-0"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.04, filter: 'blur(8px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, transition: { duration: 0.5, ease: EASE } }}
          transition={{ duration: reduce ? 0.2 : 0.5, ease: EASE }}
        >
          <Media src={src} alt={alt} label={label} className="absolute inset-0" priority sizes={sizes} zoom={zoom} />
        </motion.div>
      </AnimatePresence>
      {/* Shade photos load quietly at the same size, so the swap is instant. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0">
        {preload
          .filter((u) => u !== src)
          .map((u) => (
            <Media key={u} src={u} alt="" className="absolute inset-0" sizes={sizes} zoom={false} />
          ))}
      </div>
    </div>
  )
}

export function ProductGallery({
  productId,
  images,
  defaultImage = null,
  shadeImages = [],
  name,
  swatchNote,
  category,
}: {
  productId: string
  images: string[]
  /** The photo of the shade the product opens on: the main photo until another shade is picked. */
  defaultImage?: string | null
  shadeImages?: string[]
  name: string
  swatchNote: string | null
  category: string
}) {
  // Main photo: the default shade's, else another shade's, else the first extra photo. Extra photos follow it.
  const main = defaultImage ?? shadeImages[0] ?? images[0] ?? null
  const photos = main ? [main, ...images.filter((u) => u !== main)] : []
  const shots: { src: string | null; label: string }[] = photos.length
    ? photos.map((src) => ({ src, label: name }))
    : (PLACEHOLDER[category] ?? PLACEHOLDER.DEFAULT).map((label) => ({ src: null, label }))
  const preview = useShadePreview((s) => (s.productId === productId ? s.image : null))
  const hero = preview ?? shots[0].src
  const [i, setI] = useState(0)
  const track = useRef<HTMLDivElement>(null)

  // Phones: bring the first slide back into view when a shade photo appears there.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (preview) track.current?.scrollTo({ left: 0, behavior: 'smooth' })
  }, [preview])

  return (
    <div className="relative" data-fly-main>
      {/* Phone: swipe track */}
      <div
        ref={track}
        onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="no-scrollbar -mx-5 flex snap-x snap-mandatory overflow-x-auto md:hidden"
      >
        {shots.map((s, k) =>
          k === 0 ? (
            <Hero
              key={k}
              src={hero}
              alt={`${name} — image 1`}
              label={s.label}
              className="aspect-[3/4] w-full shrink-0 snap-center"
              sizes="100vw"
              zoom={false}
              preload={shadeImages}
            />
          ) : (
            <Media key={k} src={s.src} alt={`${name} — image ${k + 1}`} label={s.label} className="aspect-[3/4] w-full shrink-0 snap-center" sizes="100vw" zoom={false} />
          ),
        )}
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
            {k === 0 ? (
              <Hero
                src={hero}
                alt={`${name} — image 1`}
                label={s.label}
                className="aspect-[4/5] lg:aspect-[5/6]"
                sizes="(min-width:1024px) 40vw, 60vw"
                preload={shadeImages}
              />
            ) : (
              <Media src={s.src} alt={`${name} — image ${k + 1}`} label={s.label} className="aspect-[3/4]" sizes="(min-width:1024px) 40vw, 60vw" />
            )}
            {k === 0 && swatchNote && <span className="absolute bottom-4 left-4 z-10 rounded-full bg-bg px-3 py-2 text-[11px] tracking-[0.1em]">{swatchNote}</span>}
          </motion.div>
        ))}
      </div>
      {swatchNote && <p className="mt-2 text-center text-xs text-muted md:hidden">{swatchNote}</p>}
    </div>
  )
}
