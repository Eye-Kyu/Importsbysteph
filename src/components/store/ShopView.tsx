import Link from 'next/link'
import clsx from 'clsx'
import { Reveal } from '@/components/motion/Reveal'
import { ProductCard } from './ProductCard'
import { SortSelect } from './SortSelect'
import { getActiveCampaign, getBrands, getCategories, getProducts } from '@/lib/queries'
import { getSettings } from '@/lib/settings'
import type { Brand, Category } from '@/db/schema'

const ALL_INTRO = { title: 'All things', italic: 'lips', body: 'Lipsticks, glosses, liners and lip care — imported, authentic and swatched on real skin tones.' }

/** “Lip Gloss” → “Lip” + italic “Gloss”; a single word is all italic. */
function splitTitle(name: string) {
  const words = name.trim().split(/\s+/)
  return words.length > 1 ? { title: words.slice(0, -1).join(' '), italic: words.at(-1)! } : { title: '', italic: name }
}

function href(path: string, params: Record<string, string | undefined>) {
  const q = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1])).toString()
  return q ? `${path}?${q}` : path
}

function Chip({ to, on, children }: { to: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={to}
      aria-current={on ? 'page' : undefined}
      className={clsx(
        'flex h-10 shrink-0 items-center rounded-full border px-4 text-[12px] uppercase tracking-[0.12em] transition-colors duration-300',
        on ? 'border-ink bg-ink text-bg' : 'border-line hover:border-ink',
      )}
    >
      {children}
    </Link>
  )
}

/**
 * The product grid behind /shop, /shop/[category] and /brand/[slug].
 * On a brand page the category chips stay within that brand; elsewhere a brand row filters by brand.
 */
export async function ShopView({
  category,
  brand,
  brandPage,
  sort,
  q,
}: {
  category?: Category
  brand?: Brand
  /** True on /brand/[slug]: the brand is fixed and the chips are its categories. */
  brandPage?: boolean
  sort?: string
  q?: string
}) {
  const [items, settings, campaign, categories, brands] = await Promise.all([
    getProducts({ categoryId: category?.id, brandId: brand?.id, sort: sort as 'new' | 'price-asc' | 'price-desc' | undefined, q }),
    getSettings(),
    getActiveCampaign(),
    getCategories(),
    brandPage ? Promise.resolve([]) : getBrands(),
  ])

  // On a brand page, only offer the categories this brand actually has.
  let chipCats = categories
  if (brandPage && brand) {
    const has = new Set((await getProducts({ brandId: brand.id })).map((p) => p.categoryId))
    chipCats = categories.filter((c) => has.has(c.id))
  }
  const base = brandPage && brand ? `/brand/${brand.slug}` : '/shop'
  const catHref = (c?: Category) =>
    brandPage ? href(base, { category: c?.slug, sort }) : href(c ? `/shop/${c.slug}` : '/shop', { brand: brand?.slug, sort })
  const brandHref = (b?: Brand) => href(category ? `/shop/${category.slug}` : '/shop', { brand: b?.slug, sort, q })

  const intro =
    brandPage && brand
      ? { ...splitTitle(brand.name), body: brand.description ?? '' }
      : category
        ? { ...splitTitle(category.name), body: category.description ?? '' }
        : ALL_INTRO

  return (
    <div className="container-lux pb-24 pt-8 md:pt-14">
      <header className="mb-8 flex flex-col gap-4 md:mb-12">
        {brandPage && brand?.logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={brand.logo} alt="" className="h-14 w-auto self-start object-contain" />
        )}
        {brandPage && <span className="eyebrow text-accent-text">The brand</span>}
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
        {!q && intro.body && <p className="max-w-lg font-light text-muted">{intro.body}</p>}
      </header>

      <div className="sticky top-16 z-30 -mx-5 mb-8 flex flex-col gap-3 border-y border-line bg-bg/90 px-5 py-3 backdrop-blur-lg md:top-20 md:mx-0 md:px-0">
        <div className="flex items-center justify-between gap-4">
          <nav aria-label="Categories" className="no-scrollbar flex gap-2 overflow-x-auto">
            <Chip to={catHref()} on={!category}>All</Chip>
            {chipCats.map((c) => (
              <Chip key={c.id} to={catHref(c)} on={c.id === category?.id}>
                {c.name}
              </Chip>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-4">
            <span className="hidden text-[13px] text-muted md:inline">{items.length} products</span>
            <SortSelect value={sort ?? ''} />
          </div>
        </div>
        {brands.length > 0 && (
          <nav aria-label="Brands" className="no-scrollbar flex items-center gap-2 overflow-x-auto">
            <span className="eyebrow shrink-0 pr-1 text-muted">Brand</span>
            <Chip to={brandHref()} on={!brand}>All</Chip>
            {brands.map((b) => (
              <Chip key={b.id} to={brandHref(b)} on={b.id === brand?.id}>
                {b.name}
              </Chip>
            ))}
          </nav>
        )}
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
