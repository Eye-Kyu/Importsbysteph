import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Reveal } from '@/components/motion/Reveal'
import { BuyBox } from '@/components/store/BuyBox'
import { ProductCard } from '@/components/store/ProductCard'
import { ProductGallery } from '@/components/store/ProductGallery'
import { LipProfile } from '@/components/store/LipProfile'
import { getActiveCampaign, getProductBySlug } from '@/lib/queries'
import { getSettings } from '@/lib/settings'
import { ksh } from '@/lib/format'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const p = await getProductBySlug(slug)
  if (!p) return { title: 'Not found' }
  const description = p.description || p.subtitle || `${p.name}, from Imports by Steph`
  return {
    title: p.name,
    description,
    openGraph: { title: p.name, description, images: p.images.slice(0, 1) },
  }
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const [p, settings, campaign] = await Promise.all([getProductBySlug(slug), getSettings(), getActiveCampaign()])
  if (!p) notFound()
  const showStock = campaign?.showStockNudges ?? true
  const matches = p.reviews.map((r) => r.shadeMatch).filter((f): f is number => !!f)
  const matchAvg = matches.length ? matches.reduce((a, b) => a + b, 0) / matches.length : null
  const catHref = p.category ? `/shop/${p.category.slug}` : '/shop'
  const details = [...p.details, ...(p.ingredients ? [`Key ingredients: ${p.ingredients}`] : [])]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.description,
    image: p.images,
    brand: { '@type': 'Brand', name: p.brand?.name ?? 'Imports by Steph' },
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'KES',
      lowPrice: Math.min(...p.variants.map((v) => v.price ?? p.price)),
      highPrice: Math.max(...p.variants.map((v) => v.price ?? p.price)),
      availability: p.variants.some((v) => v.stock > 0) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  }

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav aria-label="Breadcrumb" className="container-lux pt-5 text-[11px] uppercase tracking-[0.12em] text-muted md:pt-7">
        <Link href="/shop" className="link-underline">Shop</Link> / <Link href={catHref} className="link-underline">{p.category?.name ?? 'All'}</Link> / <span className="text-ink">{p.name}</span>
      </nav>

      <section className="container-lux grid gap-8 pb-20 pt-5 md:grid-cols-[1.25fr_1fr] md:gap-10 md:pb-28 md:pt-7 lg:gap-16">
        <ProductGallery productId={p.id} images={p.images} shadeImages={[...new Set(p.variants.map((v) => v.image).filter((x): x is string => !!x))]} name={p.name} swatchNote={p.swatchNote} category={p.category?.type ?? 'other'} />
        <div className="md:sticky md:top-24 md:self-start">
          <BuyBox
            p={{
              id: p.id,
              slug: p.slug,
              name: p.name,
              subtitle: p.subtitle,
              type: p.category?.type ?? null,
              brand: p.brand ? { name: p.brand.name, slug: p.brand.slug } : null,
              price: p.price,
              badge: p.badge,
              description: p.description,
              details,
              image: p.images[0] ?? null,
              swatchNote: p.swatchNote,
              variants: p.variants.map((v) => ({ id: v.id, colour: v.colour, colourHex: v.colourHex, size: v.size, stock: v.stock, price: v.price, image: v.image })),
            }}
            cutoffHour={settings.sameDayCutoffHour}
            lowStock={settings.lowStockThreshold}
            showStock={showStock}
          >
            <LipProfile finish={p.finish} coverage={p.coverage} wearTime={p.wearTime} benefit={p.benefit} />
            {p.howToUse && (
              <details className="group rounded-2xl border border-line px-5 py-1">
                <summary className="eyebrow flex min-h-12 cursor-pointer list-none items-center justify-between">
                  How to wear it <span className="text-lg transition-transform duration-300 group-open:rotate-45">+</span>
                </summary>
                <p className="pb-4 text-sm leading-relaxed text-muted">{p.howToUse}</p>
              </details>
            )}
          </BuyBox>
        </div>
      </section>

      {p.pairs.length > 0 && (
        <section className="bg-soft py-16 md:py-24">
          <div className="container-lux">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-3 md:mb-10">
              <h2 className="font-display text-4xl leading-none md:text-5xl">
                Better <em>together</em>
              </h2>
              <span className="text-sm text-muted">Steph’s picks to wear with the {p.name}</span>
            </div>
            <div className="rail no-scrollbar -mx-5 flex snap-x gap-4 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 lg:grid-cols-4 lg:gap-6">
              {p.pairs.map((x, i) => (
                <Reveal key={x.id} delay={i * 0.08} className="w-[62%] shrink-0 snap-start xs:w-[45%] md:w-auto">
                  <ProductCard p={x} showStock={showStock} lowStock={settings.lowStockThreshold} />
                </Reveal>
              ))}
            </div>
            {p.pairs.length > 1 && (
              <p className="mt-8 text-sm text-muted">
                The full lip: {p.name} with {p.pairs.slice(0, 2).map((x) => x.name).join(' and ')} — {ksh(p.price + p.pairs.slice(0, 2).reduce((n, x) => n + x.price, 0))}
              </p>
            )}
          </div>
        </section>
      )}

      <section className="container-lux grid gap-10 py-16 md:grid-cols-[1fr_2fr] md:py-24 lg:gap-16">
        <div className="flex flex-col gap-4">
          <h2 className="font-display text-4xl leading-none md:text-5xl">
            Swatched <em>by you</em>
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            {p.reviews.length ? `From ${p.reviews.length} customer${p.reviews.length > 1 ? 's' : ''} who bought it.` : 'Reviews from verified buyers appear here once the first orders arrive.'}
          </p>
          {matchAvg !== null && (
            <div className="mt-3 flex flex-col gap-2">
              <span className="eyebrow">Shade vs. photos</span>
              <div className="relative h-1 rounded-full bg-line">
                <span className="absolute -top-[5px] h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-accent ring-2 ring-ink" style={{ left: `${((matchAvg - 1) / 2) * 100}%` }} />
              </div>
              <div className="flex justify-between text-xs text-muted">
                <span>Lighter</span>
                <span>True to photo</span>
                <span>Deeper</span>
              </div>
            </div>
          )}
        </div>
        <div className="grid gap-8 sm:grid-cols-2">
          {p.reviews.map((r) => (
            <figure key={r.id} className="flex flex-col gap-3 border-t border-line pt-5">
              <blockquote className="font-display text-2xl italic leading-snug">“{r.body}”</blockquote>
              <figcaption className="eyebrow text-muted">
                {r.name}
                {r.skinTone ? ` · ${r.skinTone} skin` : ''} · Verified buyer
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  )
}
