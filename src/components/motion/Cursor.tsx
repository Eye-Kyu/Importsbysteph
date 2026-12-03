'use client'
import { motion, useMotionValue, useSpring } from 'motion/react'
import { useEffect, useState } from 'react'

/**
 * A small ink dot with a trailing ring. Over anything with data-cursor="View"
 * (product images, look photos) the ring grows and shows the label.
 * Only on devices with a fine pointer and when the user hasn't asked for reduced motion.
 */
export function Cursor() {
  const [enabled, setEnabled] = useState(false)
  const [label, setLabel] = useState<string | null>(null)
  const [hoverLink, setHoverLink] = useState(false)
  const [down, setDown] = useState(false)
  const [visible, setVisible] = useState(false)
  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const rx = useSpring(x, { stiffness: 260, damping: 26, mass: 0.6 })
  const ry = useSpring(y, { stiffness: 260, damping: 26, mass: 0.6 })

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!fine || reduced) return
    setEnabled(true)
    document.documentElement.classList.add('has-cursor')

    const move = (e: PointerEvent) => {
      x.set(e.clientX)
      y.set(e.clientY)
      setVisible(true)
      const t = e.target as HTMLElement | null
      const c = t?.closest<HTMLElement>('[data-cursor]')
      setLabel(c?.dataset.cursor ?? null)
      setHoverLink(!c && !!t?.closest('a,button,[role="button"],label,select'))
    }
    const leave = () => setVisible(false)
    const d = () => setDown(true)
    const u = () => setDown(false)
    window.addEventListener('pointermove', move)
    document.addEventListener('pointerleave', leave)
    window.addEventListener('pointerdown', d)
    window.addEventListener('pointerup', u)
    return () => {
      document.documentElement.classList.remove('has-cursor')
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', leave)
      window.removeEventListener('pointerdown', d)
      window.removeEventListener('pointerup', u)
    }
  }, [x, y])

  if (!enabled) return null
  const size = label ? 84 : hoverLink ? 44 : 30
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100]" style={{ opacity: visible ? 1 : 0, transition: 'opacity .3s' }}>
      <motion.div
        className="absolute left-0 top-0 rounded-full bg-ink"
        style={{ x, y, translateX: '-50%', translateY: '-50%', width: 6, height: 6, opacity: label ? 0 : 1 }}
      />
      <motion.div
        className="absolute left-0 top-0 flex items-center justify-center rounded-full border text-[10px] uppercase tracking-[0.2em]"
        style={{ x: rx, y: ry, translateX: '-50%', translateY: '-50%' }}
        animate={{
          width: size,
          height: size,
          scale: down ? 0.85 : 1,
          backgroundColor: label ? 'var(--ink)' : 'rgba(0,0,0,0)',
          borderColor: label ? 'var(--ink)' : 'var(--muted)',
          color: 'var(--bg)',
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
      >
        {label}
      </motion.div>
    </div>
  )
}
