import Link from 'next/link'
import clsx from 'clsx'
import { Reveal } from '@/components/motion/Reveal'
import { ProductCard } from './ProductCard'
import { SortSelect } from './SortSelect'
import { getActiveCampaign, getProducts } from '@/lib/queries'
import { getSettings } from '@/lib/settings'
import type { Category } from '@/db/schema'

const CHIPS = [
  { href: '/shop', label: 'All', cat: undefined },
  { href: '/shop/lipstick', label: 'Lipsticks', cat: 'LIPSTICK' },
  { href: '/shop/lip-gloss', label: 'Gloss', cat: 'LIP_GLOSS' },
  { href: '/shop/lip-liner', label: 'Liners', cat: 'LIP_LINER' },
  { href: '/shop/lip-oil', label: 'Lip Oils', cat: 'LIP_OIL' },
  { href: '/shop/lip-care', label: 'Lip Care', cat: 'LIP_CARE' },
  { href: '/shop/bundles', label: 'Bundles', cat: 'BUNDLE' },
] as const

const INTRO: Record<string, { title: string; italic: string; body: string }> = {
  ALL: { title: 'All things', italic: 'lips', body: 'Lipsticks, glosses, liners and lip care — imported, authentic and swatched on real skin tones.' },
  LIPSTICK: { title: 'Lip', italic: 'sticks', body: 'Velvet mattes and creamy satins, in nudes made for melanin and reds that mean business.' },
  LIP_GLOSS: { title: 'Lip', italic: 'gloss', body: 'Glass shine, juicy shimmer and never sticky. Wear alone or over your favourite liner.' },
  LIP_LINER: { title: 'Lip', italic: 'liners', body: 'Creamy, long-wear liners to define, overline and make any gloss a whole look.' },
  LIP_OIL: { title: 'Lip', italic: 'oils', body: 'Tinted, nourishing oils that leave a soft, glossy flush.' },
  LIP_CARE: { title: 'Lip', italic: 'care', body: 'Scrubs, masks and balms for soft, smooth lips under every look.' },
  BUNDLE: { title: 'Better', italic: 'together', body: 'Liner + gloss combos and sets, priced to save you more than buying alone.' },
}

export async function ShopView({ category, sort, q }: { category?: Category; sort?: string; q?: string }) {
  const [items, settings, campaign] = await Promise.all([
    getProducts({ category, sort: sort as 'new' | 'price-asc' | 'price-desc' | undefined, q }),
    getSettings(),
    getActiveCampaign(),
  ])
  const intro = INTRO[category ?? 'ALL'] ?? INTRO.ALL
  return (
    <div className="container-lux pb-24 pt-8 md:pt-14">
      <header className="mb-8 flex flex-col gap-4 md:mb-12">
        <h1 className="font-display text-[clamp(48px,9vw,88px)] leading-[0.95]">
          {q ? (
            <>
              Results for <em>“{q}”</em>
            </>
          ) : (
            <>
              {intro.title} {intro.italic && <em>{intro.italic}</em>}
            </>
          )}
        </h1>
        {!q && <p className="max-w-lg font-light text-muted">{intro.body}</p>}
      </header>

      <div className="sticky top-16 z-30 -mx-5 mb-8 flex items-center justify-between gap-4 border-y border-line bg-bg/90 px-5 py-3 backdrop-blur-lg md:top-20 md:mx-0 md:px-0">
        <nav aria-label="Categories" className="no-scrollbar flex gap-2 overflow-x-auto">
          {CHIPS.map((c) => {
            const on = c.cat === category
            return (
              <Link
                key={c.href}
                href={c.href}
                aria-current={on ? 'page' : undefined}
                className={clsx(
                  'flex h-10 shrink-0 items-center rounded-full border px-4 text-[12px] uppercase tracking-[0.12em] transition-colors duration-300',
                  on ? 'border-ink bg-ink text-bg' : 'border-line hover:border-ink',
                )}
              >
                {c.label}
              </Link>
            )
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-4">
          <span className="hidden text-[13px] text-muted md:inline">{items.length} products</span>
          <SortSelect value={sort ?? ''} />
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-5 py-24 text-center">
          <p className="font-display text-3xl">Nothing here yet.</p>
          <p className="text-muted">Try another search, or ask Steph on WhatsApp — she may have it on the way.</p>
          <Link href="/shop" className="btn btn-line">
            See everything
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5 md:gap-y-14 lg:grid-cols-4 lg:gap-x-6">
          {items.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 0.06}>
              <ProductCard p={p} showStock={campaign?.showStockNudges ?? true} lowStock={settings.lowStockThreshold} priority={i < 4} />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  )
}
