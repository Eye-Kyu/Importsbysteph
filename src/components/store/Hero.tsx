'use client'
import { motion, useScroll, useTransform } from 'motion/react'
import Link from 'next/link'
import { useRef } from 'react'
import { Magnetic } from '@/components/motion/Magnetic'
import { RevealLines } from '@/components/motion/Reveal'
import { Countdown } from '@/components/ui/Countdown'
import { Media } from '@/components/ui/Media'
import { ksh } from '@/lib/format'
import type { CardProduct } from '@/lib/queries'

export function Hero({
  eyebrow,
  headline,
  subheadline,
  image,
  cta,
  endsAt,
  showCountdown,
  feature,
}: {
  eyebrow: string
  headline: string
  subheadline: string
  image: string | null
  cta: string
  endsAt: string | null
  showCountdown: boolean
  feature: CardProduct | null
}) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '14%'])
  const scale = useTransform(scrollYProgress, [0, 1], [1.06, 1.16])

  // Italicise the first word of the second line (“Glossy, juicy, *totally* you.”)
  const words = headline.split(' ')
  const mid = Math.ceil(words.length / 2)
  const line1 = words.slice(0, Math.max(1, mid)).join(' ')
  const line2 = words.slice(Math.max(1, mid))

  return (
    <section ref={ref} className="container-lux grid gap-10 pb-16 pt-6 md:gap-12 md:pb-24 md:pt-10 lg:grid-cols-[1fr_1.2fr] lg:items-stretch lg:gap-14">
      <div className="order-2 flex flex-col justify-center gap-6 md:gap-8 lg:order-1">
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="eyebrow flex items-center gap-3 text-accent-text"
        >
          <span className="h-px w-10 bg-accent-text" />
          {eyebrow}
        </motion.div>
        <h1 className="font-display text-[clamp(44px,10vw,96px)] leading-[0.98] tracking-[-0.03em] md:text-[clamp(60px,7.5vw,96px)]">
          <RevealLines
            lines={[
              line1,
              <>
                <em>{line2[0] ?? ''}</em> {line2.slice(1).join(' ')}
              </>,
            ]}
          />
        </h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.9 }}
          className="max-w-md text-base font-light leading-relaxed text-muted md:text-[17px]"
        >
          {subheadline}
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.75 }}
          className="flex flex-col gap-3 xs:flex-row"
        >
          <Magnetic>
            <Link href="/shop" className="btn btn-accent w-full xs:w-auto">
              {cta}
            </Link>
          </Magnetic>
          <Magnetic>
            <Link href="/lip-match" className="btn btn-line w-full xs:w-auto">
              Find your lip match
            </Link>
          </Magnetic>
        </motion.div>
        {showCountdown && endsAt && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="max-w-md border-t border-line pt-5">
            <span className="eyebrow mb-3 block text-muted">Launch prices end in</span>
            <Countdown to={endsAt} />
          </motion.div>
        )}
      </div>

      <div className="relative order-1 aspect-[4/5] overflow-hidden rounded-3xl md:aspect-[16/11] lg:order-2 lg:aspect-auto lg:min-h-[640px]">
        <motion.div style={{ y, scale }} className="absolute inset-0">
          <Media
            src={image}
            alt={headline}
            label="Campaign photo — glossy lilac lips, close-up, soft studio light"
            className="h-full w-full"
            priority
            zoom={false}
            sizes="(min-width: 1024px) 55vw, 100vw"
          />
        </motion.div>
        {feature && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1 }} className="absolute bottom-4 left-4 md:bottom-6 md:left-6">
            <Link href={`/product/${feature.slug}`} className="group flex flex-col gap-1 rounded-2xl bg-bg px-4 py-3 md:px-5 md:py-4">
              <span className="font-display text-lg md:text-[22px]">{feature.name}</span>
              <span className="text-xs text-muted md:text-[13px]">
                {ksh(feature.price)}
                {feature.totalStock > 0 && feature.totalStock <= 12 ? ` · Only ${feature.totalStock} left` : ''}
                <span className="ml-2 inline-block transition-transform group-hover:translate-x-1">→</span>
              </span>
            </Link>
          </motion.div>
        )}
      </div>
    </section>
  )
}
