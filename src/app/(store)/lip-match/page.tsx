import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'
import { Reveal, RevealLines } from '@/components/motion/Reveal'
import { LipMatch } from '@/components/store/LipMatch'
import { ProductCard } from '@/components/store/ProductCard'
import { Media } from '@/components/ui/Media'
import { getCategories, getProducts } from '@/lib/queries'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Lip Match — find your shade in 60 seconds',
  description: 'Three quick questions about your skin tone, vibe and finish, and we match you to a lip colour and the liner to go with it.',
}

export default async function LipMatchPage() {
  const [all, bundles, settings, categories] = await Promise.all([getProducts({}), getProducts({ type: 'bundle' }), getSettings(), getCategories()])
  const bundlesHref = `/shop/${categories.find((c) => c.type === 'bundle')?.slug ?? ''}`.replace(/\/$/, '')
  // Lips only: colours to match, liners to pair. Care, bundles and other categories (e.g. blush) stay out.
  const colour = all.filter((p) => p.type === 'colour' || p.type === 'liner')

  return (
    <>
      <div className="glam-band">
        <section className="container-lux grid gap-10 pb-16 pt-10 md:pb-24 md:pt-16 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-16">
          <div className="flex flex-col gap-6">
            <span className="eyebrow text-accent-text">Lip Match</span>
            <h1 className="font-display text-[clamp(44px,8.5vw,92px)] leading-[0.98]">
              <RevealLines lines={['Your perfect', <em key="m">lip shade,</em>, 'in 60 seconds.']} />
            </h1>
            <p className="max-w-md font-light leading-relaxed text-muted">
              Answer three quick questions and we’ll match you to a shade made for your skin tone — plus the liner that finishes it.
            </p>
            <div className="flex flex-col gap-3 xs:flex-row">
              <Link href="#finder" className="btn btn-accent">
                Start the quiz
              </Link>
              <Link href={bundlesHref} className="btn btn-line">
                Shop combos
              </Link>
            </div>
          </div>
          <Media src={null} alt="Lip Match" label="Close-up: three lip swatches on three skin tones, lilac backdrop" className="aspect-[4/5] rounded-3xl md:aspect-[16/11] lg:aspect-[4/5]" priority zoom={false} />
        </section>
      </div>

      <LipMatch products={colour} />

      {bundles.length > 0 && (
        <section className="container-lux py-20 md:py-28" aria-labelledby="bt-h">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10">
            <Reveal>
              <h2 id="bt-h" className="font-display text-4xl leading-none md:text-5xl">
                Better <em>together</em>
              </h2>
            </Reveal>
            <span className="text-sm text-muted">Liner + colour combos, priced as a set</span>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4 lg:gap-x-6">
            {bundles.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.06}>
                <ProductCard p={p} lowStock={settings.lowStockThreshold} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <section className="container-lux flex flex-col items-start gap-5 border-t border-line py-16 md:flex-row md:items-center md:justify-between md:py-20">
        <div className="flex items-center gap-4">
          <ShieldCheck size={28} strokeWidth={1.2} className="shrink-0 text-accent-text" />
          <p className="max-w-xl text-[15px] leading-relaxed text-muted">
            Every product is a 100% authentic import, sealed and stored away from heat. Still not sure? Message Steph on WhatsApp and she’ll help you pick your shade.
          </p>
        </div>
      </section>
    </>
  )
}
