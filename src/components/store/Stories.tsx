'use client'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import clsx from 'clsx'
import type { StoryGroup } from '@/lib/queries'

const SEEN_KEY = 'ibs-stories-seen'

function readSeen(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]'))
  } catch {
    return new Set()
  }
}

/** Cover of a circle: the first slide (a video shows its first frame). */
function Cover({ slide }: { slide: StoryGroup['slides'][number] }) {
  if (slide.mediaType === 'video') {
    return <video src={`${slide.media}#t=0.1`} muted playsInline preload="metadata" className="h-full w-full object-cover" aria-hidden="true" />
  }
  return <Image src={slide.media} alt="" fill sizes="96px" className="object-cover" />
}

/** Instagram-style stories: a row of circles, each opening a full-screen viewer. */
export function Stories({ groups }: { groups: StoryGroup[] }) {
  const [seen, setSeen] = useState<Set<string>>(new Set())
  const [open, setOpen] = useState<number | null>(null)
  const opener = useRef<HTMLButtonElement | null>(null)

  useEffect(() => setSeen(readSeen()), [])

  const markSeen = useCallback((id: string) => {
    setSeen((prev) => {
      if (prev.has(id)) return prev
      const next = new Set(prev).add(id)
      try {
        localStorage.setItem(SEEN_KEY, JSON.stringify([...next].slice(-300)))
      } catch {}
      return next
    })
  }, [])

  if (!groups.length) return null

  return (
    <section aria-label="Stories" className="pt-8 md:pt-12">
      <ul className="container-lux rail no-scrollbar flex snap-x gap-4 overflow-x-auto pb-2 md:gap-6">
        {groups.map((g, i) => {
          const done = g.slides.every((s) => seen.has(s.id))
          return (
            <li key={g.name} className="shrink-0 snap-start">
              <button
                type="button"
                onClick={(e) => {
                  opener.current = e.currentTarget
                  setOpen(i)
                }}
                className="group flex w-[84px] flex-col items-center gap-2 md:w-[100px]"
                aria-label={`Watch ${g.name} story${done ? '' : ' (new)'}`}
                data-cursor="Watch"
              >
                <span
                  className={clsx(
                    'rounded-full p-[3px] transition-transform duration-300 group-hover:scale-105 group-active:scale-95',
                    done ? 'bg-line' : 'bg-[conic-gradient(from_210deg,#e2a9f1,#7e3396,#e2a9f1,#f6c7da,#e2a9f1)]',
                  )}
                >
                  <span className="block rounded-full bg-bg p-[3px]">
                    <span className="relative block h-[70px] w-[70px] overflow-hidden rounded-full bg-photo md:h-[84px] md:w-[84px]">
                      <Cover slide={g.slides[0]} />
                    </span>
                  </span>
                </span>
                <span className={clsx('line-clamp-1 text-center text-[12px] tracking-wide', done && 'text-muted')}>{g.name}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <AnimatePresence>
        {open !== null && (
          <Viewer
            groups={groups}
            start={open}
            onSeen={markSeen}
            onClose={() => {
              setOpen(null)
              opener.current?.focus()
            }}
          />
        )}
      </AnimatePresence>
    </section>
  )
}

function Viewer({ groups, start, onSeen, onClose }: { groups: StoryGroup[]; start: number; onSeen: (id: string) => void; onClose: () => void }) {
  const [gi, setGi] = useState(start)
  const [si, setSi] = useState(0)
  const [progress, setProgress] = useState(0)
  const [paused, setPaused] = useState(false)
  const [muted, setMuted] = useState(true)
  const [mounted, setMounted] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const dialog = useRef<HTMLDivElement>(null)
  const press = useRef<{ x: number; y: number; t: number } | null>(null)
  const done = useRef(0)
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const group = groups[gi]
  const slide = group.slides[si]

  const next = useCallback(() => {
    if (si < group.slides.length - 1) setSi(si + 1)
    else if (gi < groups.length - 1) {
      setGi(gi + 1)
      setSi(0)
    } else onClose()
  }, [si, gi, group.slides.length, groups.length, onClose])

  const prev = useCallback(() => {
    if (si > 0) setSi(si - 1)
    else if (gi > 0) {
      setGi(gi - 1)
      setSi(groups[gi - 1].slides.length - 1)
    } else {
      done.current = 0
      setProgress(0)
    }
  }, [si, gi, groups])

  useEffect(() => setMounted(true), [])

  // New slide: reset the bar and remember it was seen.
  useEffect(() => {
    done.current = 0
    setProgress(0)
    onSeen(slide.id)
  }, [slide.id, onSeen])

  // Images advance on a timer; videos follow their own playback.
  useEffect(() => {
    if (slide.mediaType !== 'image' || paused) return
    const ms = Math.max(2, slide.durationSec) * 1000
    let last = performance.now()
    let raf = 0
    const tick = (now: number) => {
      done.current += (now - last) / ms
      last = now
      if (done.current >= 1) return next()
      setProgress(done.current)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [slide.id, slide.mediaType, slide.durationSec, paused, next])

  useEffect(() => {
    const v = video.current
    if (!v) return
    if (paused) v.pause()
    else void v.play().catch(() => {})
  }, [paused, slide.id])

  // Lock the page behind, focus the dialog, keyboard controls.
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.current?.focus()
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [mounted])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight') next()
      else if (e.key === 'ArrowLeft') prev()
      else if (e.key === ' ') {
        e.preventDefault()
        setPaused((p) => !p)
      } else if (e.key === 'Tab') {
        // Keep focus inside the viewer.
        const f = dialog.current?.querySelectorAll<HTMLElement>('button, a[href]')
        if (!f?.length) return
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, onClose])

  function onPointerDown(e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest('a,button')) return
    press.current = { x: e.clientX, y: e.clientY, t: Date.now() }
    holdTimer.current = setTimeout(() => setPaused(true), 180)
  }
  function onPointerUp(e: React.PointerEvent) {
    if (holdTimer.current) clearTimeout(holdTimer.current)
    const p = press.current
    press.current = null
    if (!p) return
    const dy = e.clientY - p.y
    const dx = e.clientX - p.x
    const held = Date.now() - p.t > 180
    if (held) setPaused(false)
    if (dy > 80 && Math.abs(dy) > Math.abs(dx)) return onClose()
    if (Math.abs(dx) > 60) return dx < 0 ? next() : prev()
    if (held) return
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    if (e.clientX - r.left < r.width * 0.3) prev()
    else next()
  }

  if (!mounted) return null

  return createPortal(
    <motion.div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={`${group.name} story`}
      tabIndex={-1}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[150] flex items-center justify-center bg-black/95 outline-none"
    >
      <button type="button" onClick={prev} aria-label="Previous" className="absolute left-6 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 md:flex">
        <ChevronLeft size={22} />
      </button>
      <button type="button" onClick={next} aria-label="Next" className="absolute right-6 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 md:flex">
        <ChevronRight size={22} />
      </button>

      <motion.div
        key={gi}
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          press.current = null
          setPaused(false)
        }}
        onContextMenu={(e) => e.preventDefault()}
        className="relative h-full w-full touch-none select-none overflow-hidden bg-black md:h-[92vh] md:w-auto md:max-w-[460px] md:rounded-3xl md:[aspect-ratio:9/16]"
      >
        {slide.mediaType === 'video' ? (
          <video
            key={slide.id}
            ref={video}
            src={slide.media}
            autoPlay
            playsInline
            muted={muted}
            onTimeUpdate={(e) => {
              const v = e.currentTarget
              if (v.duration) setProgress(v.currentTime / v.duration)
            }}
            onEnded={next}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <Image key={slide.id} src={slide.media} alt={slide.caption ?? group.name} fill priority sizes="(min-width: 768px) 460px, 100vw" className="object-cover" />
        )}

        {/* Top: progress bars + header */}
        <div className="absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/60 to-transparent px-3 pb-10 pt-3">
          <div className="flex gap-1" aria-hidden="true">
            {group.slides.map((s, i) => (
              <span key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                <span className="block h-full rounded-full bg-white" style={{ width: `${(i < si ? 1 : i === si ? progress : 0) * 100}%` }} />
              </span>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-3 text-white">
            <span className="relative h-8 w-8 overflow-hidden rounded-full border border-white/60 bg-photo">
              <Cover slide={group.slides[0]} />
            </span>
            <span className="flex-1 text-sm font-medium">{group.name}</span>
            <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Play' : 'Pause'} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10">
              {paused ? <Play size={18} /> : <Pause size={18} />}
            </button>
            {slide.mediaType === 'video' && (
              <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Unmute' : 'Mute'} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10">
                {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
            )}
            <button type="button" onClick={onClose} aria-label="Close stories" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10">
              <X size={22} />
            </button>
          </div>
        </div>

        {/* Bottom: caption + call to action */}
        {(slide.caption || slide.href) && (
          <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-4 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-6 pb-8 pt-20 text-center text-white">
            {slide.caption && <p className="font-display text-2xl leading-tight md:text-3xl">{slide.caption}</p>}
            {slide.href && (
              <Link href={slide.href} onClick={onClose} className="btn btn-accent min-h-12 px-7">
                {slide.ctaLabel || 'Shop now'}
              </Link>
            )}
          </div>
        )}
      </motion.div>
    </motion.div>,
    document.body,
  )
}
