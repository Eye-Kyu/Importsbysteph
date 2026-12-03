import Link from 'next/link'
import { ShieldCheck, MessageCircle, Sparkles } from 'lucide-react'
import { desc, eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { Reveal } from '@/components/motion/Reveal'
import { Magnetic } from '@/components/motion/Magnetic'
import { Hero } from '@/components/store/Hero'
import { ProductCard } from '@/components/store/ProductCard'
import { ShopTheLook } from '@/components/store/ShopTheLook'
import { Media } from '@/components/ui/Media'
import { getActiveCampaign, getLook, getProducts } from '@/lib/queries'
import { getSettings } from '@/lib/settings'
import { ksh } from '@/lib/format'

export const dynamic = 'force-dynamic'

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP || ''

const CATEGORIES = [
  { href: '/shop/lipstick', name: 'Lipsticks', benefit: 'Bold colour', from: 1200, shot: 'Lipstick bullets in a row, lilac backdrop' },
  { href: '/shop/lip-gloss', name: 'Gloss', benefit: 'Glass shine', from: 900, shot: 'Gloss wands dripping, macro' },
  { href: '/shop/lip-liner', name: 'Liners', benefit: 'Define', from: 600, shot: 'Liner pencils fanned out' },
  { href: '/shop/lip-care', name: 'Lip Care', benefit: 'Nourish', from: 700, shot: 'Scrub, mask and balm on white' },
  { href: '/shop/bundles', name: 'Bundles', benefit: 'Save more', from: 1400, shot: 'Liner + gloss duo flat-lay' },
]

export default async function Home() {
  const [campaign, settings, newIn, bestsellers, bundles] = await Promise.all([
    getActiveCampaign(),
    getSettings(),
    getProducts({ sort: 'new', limit: 8 }),
    getProducts({ limit: 8 }),
    getProducts({ category: 'BUNDLE', limit: 3 }),
  ])
  const look = await getLook(campaign?.lookId)
  const reviews = await db.query.reviews.findMany({
    where: eq(schema.reviews.approved, true),
    orderBy: [desc(schema.reviews.createdAt)],
    limit: 3,
    with: { product: { columns: { name: true, slug: true } } },
  })
  const showStock = campaign?.showStockNudges ?? true
  const arrivals = (campaign?.items.length ? [...campaign.items, ...newIn.filter((p) => !campaign.items.find((c) => c.id === p.id))] : newIn).slice(0, 8)
  const faves = bestsellers.filter((p) => p.category !== 'BUNDLE').slice(0, 3)
  const cutoff = settings.sameDayCutoffHour > 12 ? `${settings.sameDayCutoffHour - 12} pm` : `${settings.sameDayCutoffHour} am`

  return (
    <>
      <Hero
        eyebrow={campaign?.eyebrow ?? 'New shades just landed'}
        headline={campaign?.headline ?? 'Glossy, juicy, totally you.'}
        subheadline={campaign?.subheadline ?? 'Lipsticks, glosses, liners and lip care — authentic imports, delivered across Nairobi today.'}
        image={campaign?.heroImage ?? null}
        cta={campaign?.ctaLabel ?? 'Shop all lips'}
        endsAt={campaign?.endsAt.toISOString() ?? null}
        showCountdown={!!campaign?.showCountdown}
        feature={campaign?.items[0] ?? newIn[0] ?? null}
      />

      {/* Marquee of promises */}
      <div className="overflow-hidden border-y border-line bg-accent py-3 text-accent-ink" aria-hidden="true">
        <div className="flex w-max animate-[marquee_28s_linear_infinite] gap-10 whitespace-nowrap text-[12px] font-medium uppercase tracking-[0.2em]">
          {Array.from({ length: 2 }).flatMap((_, k) =>
            ['100% authentic imports', 'Same-day in Nairobi', 'M-Pesa or card', 'Swatched on every skin tone', 'Liner + gloss combos', 'Pick Up Mtaani countrywide'].map((t) => (
              <span key={`${k}${t}`} className="flex items-center gap-10">
                {t} <Sparkles size={14} />
              </span>
            )),
          )}
        </div>
      </div>

      {/* Categories — swipe on phones, five-up on desktop */}
      <section aria-label="Shop by category" className="py-16 md:py-24">
        <div className="container-lux rail no-scrollbar -mb-4 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-4 md:grid md:grid-cols-5 md:gap-4 md:overflow-visible">
          {CATEGORIES.map((c, i) => (
            <Reveal key={c.name} delay={i * 0.08} className="w-[44%] shrink-0 snap-start xs:w-[36%] md:w-auto">
              <Link href={c.href} className="zoom-host group flex flex-col gap-3" data-cursor="Shop">
                <Media src={null} alt={c.name} label={c.shot} className="aspect-square rounded-full" sizes="(min-width: 768px) 20vw, 44vw" />
                <span className="flex flex-col items-center gap-0.5 text-center">
                  <span className="font-display text-xl md:text-2xl">{c.name}</span>
                  <span className="eyebrow text-accent-text">{c.benefit}</span>
                  <span className="text-xs text-muted">From {ksh(c.from)}</span>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* New arrivals */}
      <section aria-labelledby="new-h" className="pb-20 md:pb-28">
        <div className="container-lux mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10">
          <Reveal>
            <h2 id="new-h" className="font-display text-4xl leading-none md:text-6xl">
              Just <em>landed</em>
            </h2>
          </Reveal>
          <Link href="/shop?sort=new" className="link-underline eyebrow">
            View all new in
          </Link>
        </div>
        <div className="container-lux rail no-scrollbar -mb-4 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 md:grid md:grid-cols-3 md:gap-x-5 md:gap-y-12 md:overflow-visible lg:grid-cols-4 lg:gap-x-6">
          {arrivals.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 0.08} className="w-[68%] shrink-0 snap-start xs:w-[46%] md:w-auto">
              <ProductCard p={p} showStock={showStock} lowStock={settings.lowStockThreshold} priority={i < 2} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* Lip Match band — always black */}
      <section className="glam-band py-20 md:py-28 lg:py-32" aria-labelledby="match-h">
        <div className="container-lux flex flex-col gap-12 md:gap-14">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <Reveal className="flex max-w-2xl flex-col gap-5">
              <span className="eyebrow text-accent-text">Lip Match</span>
              <h2 id="match-h" className="font-display text-[clamp(36px,6.5vw,60px)] leading-[1.02]">
                Can’t swatch through a screen?
                <br />
                <em>We’ll match you instead.</em>
              </h2>
              <p className="max-w-lg font-light leading-relaxed text-muted">Three questions about your skin tone, vibe and finish — and we pick your shade plus the liner that goes with it.</p>
            </Reveal>
            <Magnetic>
              <Link href="/lip-match#finder" className="btn btn-accent">
                Find your lip match — 60 sec
              </Link>
            </Magnetic>
          </div>
          <div className="rail no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 lg:gap-6">
            {faves.map((s, i) => (
              <Reveal key={s.id} delay={i * 0.1} className="w-[80%] shrink-0 snap-start xs:w-[60%] md:w-auto">
                <Link href={`/product/${s.slug}`} className="zoom-host group flex h-full flex-col gap-4 rounded-3xl border border-line p-5 transition-colors duration-500 hover:border-accent md:p-6" data-cursor="Discover">
                  <Media src={s.image} alt={s.name} label="Product + swatches on three skin tones" className="aspect-square rounded-2xl" />
                  <span className="eyebrow text-accent-text">{s.benefit ?? 'Bestseller'}</span>
                  <span className="font-display text-2xl leading-tight">{s.name}</span>
                  <span className="flex gap-1.5" aria-label={`${s.colours.length} shades`}>
                    {s.colours.slice(0, 8).map((c) => (
                      <span key={c.name} className="h-5 w-5 rounded-full border border-line" style={{ background: c.hex }} title={c.name} />
                    ))}
                  </span>
                  <span className="mt-auto text-sm">
                    {s.fromPrice ? 'From ' : ''}
                    {ksh(s.price)}
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
          <div className="flex flex-col gap-5 rounded-3xl border border-line p-6 md:flex-row md:items-center md:justify-between md:p-8">
            <div className="flex flex-col gap-1.5">
              <span className="font-display text-2xl">Liner + gloss = the whole look</span>
              <span className="text-sm text-muted">Our duos and trios cost less than buying each piece alone.</span>
            </div>
            <div className="flex items-center gap-3 text-[13px] text-muted">
              <ShieldCheck size={18} strokeWidth={1.4} className="shrink-0 text-accent-text" />
              100% authentic — imported and sealed
            </div>
          </div>
        </div>
      </section>

      {look && look.spots.length > 0 && (
        <ShopTheLook title={look.title} subtitle={look.subtitle} image={look.image} spots={look.spots} fullLook={campaign?.enableFullLook ?? true} />
      )}

      {/* Bundles */}
      {bundles.length > 0 && (
        <section aria-labelledby="bundles-h" className="container-lux py-20 md:py-28">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10">
            <Reveal>
              <h2 id="bundles-h" className="font-display text-4xl leading-none md:text-6xl">
                Better <em>together</em>
              </h2>
            </Reveal>
            <Link href="/shop/bundles" className="link-underline eyebrow">
              All bundles
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5">
            {bundles.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.08} className={i === 2 ? 'hidden md:block' : ''}>
                <ProductCard p={p} showStock={showStock} lowStock={settings.lowStockThreshold} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Social proof — real reviews only; Instagram tiles until they arrive */}
      <section className="container-lux pb-20 md:pb-28" aria-labelledby="worn-h">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10">
          <Reveal>
            <h2 id="worn-h" className="font-display text-4xl leading-none md:text-6xl">
              Swatched by <em>you</em>
            </h2>
          </Reveal>
          <a href={`https://instagram.com/${settings.instagram}`} target="_blank" rel="noopener noreferrer" className="eyebrow link-underline text-muted">
            Tag @{settings.instagram} · #GlamWithSteph
          </a>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-5">
          {['Customer selfie — glossy nude', 'Arm swatches, five shades', 'Customer selfie — bold berry', 'Unboxing the Glam Trio', 'Customer selfie — lilac shimmer'].map((label, i) => (
            <Reveal key={i} delay={i * 0.06} className={i === 4 ? 'hidden lg:block' : i === 3 ? 'md:hidden lg:block' : ''}>
              <Media src={null} alt="Customer photo from Instagram" label={label} className="aspect-[4/5] rounded-2xl" sizes="(min-width: 1024px) 20vw, (min-width: 768px) 33vw, 50vw" />
            </Reveal>
          ))}
        </div>
        {reviews.length > 0 && (
          <div className="mt-14 grid gap-10 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((r) => (
              <Reveal key={r.id}>
                <figure className="flex flex-col gap-4 border-t border-line pt-6">
                  <blockquote className="font-serif text-2xl italic leading-snug">“{r.body}”</blockquote>
                  <figcaption className="eyebrow text-muted">
                    {r.name}
                    {r.skinTone ? ` · ${r.skinTone} skin` : ''} · <Link href={`/product/${r.product.slug}`} className="link-underline">{r.product.name}</Link>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* Shade help on WhatsApp */}
      <section id="concierge" className="scroll-mt-24 bg-soft">
        <div className="container-lux flex flex-col gap-8 py-16 md:py-24 lg:flex-row lg:items-center lg:justify-between">
          <Reveal className="flex max-w-2xl flex-col gap-5">
            <span className="eyebrow text-accent-text">Ask Steph</span>
            <h2 className="font-display text-[clamp(36px,6vw,52px)] leading-[1.02]">
              Send a selfie.
              <br />
              <em>Get your perfect shade.</em>
            </h2>
            <p className="max-w-xl font-light leading-relaxed text-muted">
              Not sure which nude is your nude? Message us on WhatsApp with a photo in natural light and a real person replies with shade picks.
            </p>
          </Reveal>
          <Magnetic>
            <a
              href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hi Steph, can you help me pick a lip shade? 💄')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-solid min-h-14 w-full px-8 sm:w-auto"
            >
              <MessageCircle size={18} strokeWidth={1.5} /> Chat on WhatsApp
            </a>
          </Magnetic>
        </div>
      </section>

      {/* Promises */}
      <section className="container-lux py-14 md:py-20">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { t: 'Same-day in Nairobi', b: `Order by ${cutoff} and it’s on your lips tonight. Pick Up Mtaani and courier countrywide.` },
            { t: 'Pay your way', b: 'An M-Pesa prompt on your phone, or Visa and Mastercard. No paybill numbers to type.' },
            { t: '100% authentic', b: 'Imported from authorised sellers, sealed, and stored away from heat.' },
            { t: 'Shade help first', b: 'All sales are final, with no returns or exchanges, so take the Lip Match quiz or WhatsApp us a selfie before you order.' },
          ].map((x, i) => (
            <Reveal key={x.t} delay={i * 0.08} className="flex flex-col gap-2">
              <span className="font-display text-xl">{x.t}</span>
              <span className="text-sm leading-relaxed text-muted">{x.b}</span>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  )
}
