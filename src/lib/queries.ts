import 'server-only'
import { and, asc, count, desc, eq, gte, ilike, inArray, isNull, lte, min, or } from 'drizzle-orm'
import { db, schema } from '@/db'
import type { Brand, Category, CategoryType, Product, Variant } from '@/db/schema'

const s = schema

export type ProductWithVariants = Product & { variants: Variant[]; category?: Category | null; brand?: Brand | null }

/** Load these with every product that becomes a card. */
const CARD_WITH = { variants: true, category: true, brand: true } as const

export type CardProduct = {
  id: string
  slug: string
  name: string
  /** How the store treats the product's category (Lip Match, bundles); null if uncategorised */
  type: CategoryType | null
  categoryId: string | null
  categoryName: string | null
  brand: { name: string; slug: string } | null
  subtitle: string | null
  price: number
  fromPrice: boolean
  image: string | null
  hoverImage: string | null
  badge: string | null
  colours: { name: string; hex: string }[]
  totalStock: number
  /** Smallest stock among in-stock shades, used for “Only X left” nudges */
  lowest: { shade: string; stock: number } | null
  benefit: string | null
  finish: string | null
  /** Default variant for one-tap “Quick add” (first in stock) */
  quickVariant: { id: string; colour: string; size: string; price: number } | null
  shadeCount: number
  /** Every shade in the first size, for the quick-add shade picker */
  options: { id: string; colour: string; colourHex: string; size: string; stock: number; price: number }[]
}

export function toCard(p: ProductWithVariants): CardProduct {
  const vs = [...p.variants].sort((a, b) => a.sortOrder - b.sortOrder)
  const prices = vs.map((v) => v.price ?? p.price)
  const minPrice = prices.length ? Math.min(...prices) : p.price
  const colours: CardProduct['colours'] = []
  for (const v of vs) if (!colours.find((c) => c.name === v.colour)) colours.push({ name: v.colour, hex: v.colourHex })
  const inStock = vs.filter((v) => v.stock > 0)
  const lowest = inStock.length ? inStock.reduce((a, b) => (b.stock < a.stock ? b : a)) : null
  const q = inStock[0]
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    type: p.category?.type ?? null,
    categoryId: p.categoryId,
    categoryName: p.category?.name ?? null,
    brand: p.brand ? { name: p.brand.name, slug: p.brand.slug } : null,
    subtitle: p.subtitle,
    price: minPrice,
    fromPrice: new Set(prices).size > 1,
    image: p.images[0] ?? null,
    hoverImage: p.images[1] ?? null,
    badge: p.badge,
    colours,
    totalStock: vs.reduce((n, v) => n + v.stock, 0),
    lowest: lowest ? { shade: lowest.colour, stock: lowest.stock } : null,
    benefit: p.benefit,
    finish: p.finish,
    quickVariant: q ? { id: q.id, colour: q.colour, size: q.size, price: q.price ?? p.price } : null,
    shadeCount: colours.length,
    options: vs
      .filter((v) => v.size === (q?.size ?? vs[0]?.size))
      .map((v) => ({ id: v.id, colour: v.colour, colourHex: v.colourHex, size: v.size, stock: v.stock, price: v.price ?? p.price })),
  }
}

export async function getProducts(opts: {
  categoryId?: string
  type?: CategoryType
  brandId?: string
  sort?: 'new' | 'price-asc' | 'price-desc'
  q?: string
  min?: number
  max?: number
  ids?: string[]
  limit?: number
} = {}) {
  const where = [eq(s.products.active, true)]
  if (opts.categoryId) where.push(eq(s.products.categoryId, opts.categoryId))
  if (opts.brandId) where.push(eq(s.products.brandId, opts.brandId))
  if (opts.type) {
    const ids = (await getCategories()).filter((c) => c.type === opts.type).map((c) => c.id)
    if (!ids.length) return []
    where.push(inArray(s.products.categoryId, ids))
  }
  if (opts.q) where.push(or(ilike(s.products.name, `%${opts.q}%`), ilike(s.products.description, `%${opts.q}%`))!)
  if (opts.min) where.push(gte(s.products.price, opts.min))
  if (opts.max) where.push(lte(s.products.price, opts.max))
  if (opts.ids) {
    if (!opts.ids.length) return []
    where.push(inArray(s.products.id, opts.ids))
  }
  const orderBy =
    opts.sort === 'price-asc'
      ? [asc(s.products.price)]
      : opts.sort === 'price-desc'
        ? [desc(s.products.price)]
        : opts.sort === 'new'
          ? [desc(s.products.createdAt)]
          : [desc(s.products.featured), asc(s.products.sortOrder)]
  const rows = await db.query.products.findMany({
    where: and(...where),
    orderBy,
    limit: opts.limit,
    with: CARD_WITH,
  })
  return rows.map(toCard)
}

export async function getProductBySlug(slug: string) {
  const p = await db.query.products.findFirst({
    where: and(eq(s.products.slug, slug), eq(s.products.active, true)),
    with: {
      variants: { orderBy: [asc(s.variants.sortOrder)] },
      category: true,
      brand: true,
      pairings: {
        orderBy: [asc(s.pairings.sortOrder)],
        with: { to: { with: CARD_WITH } },
      },
      reviews: { where: eq(s.reviews.approved, true), orderBy: [desc(s.reviews.createdAt)], limit: 12 },
    },
  })
  if (!p) return null
  return {
    ...p,
    pairs: p.pairings.map((x) => x.to).filter((x) => x.active).map(toCard),
  }
}

/** The campaign that is published and running right now (latest start wins). */
export async function getActiveCampaign() {
  const now = new Date()
  const c = await db.query.campaigns.findFirst({
    where: and(eq(s.campaigns.published, true), lte(s.campaigns.startsAt, now), gte(s.campaigns.endsAt, now)),
    orderBy: [desc(s.campaigns.startsAt)],
    with: {
      products: {
        orderBy: [asc(s.campaignProducts.sortOrder)],
        with: { product: { with: CARD_WITH } },
      },
    },
  })
  if (!c) return null
  return { ...c, items: c.products.map((cp) => toCard(cp.product)) }
}

export async function getLook(lookId?: string | null) {
  const look = await db.query.looks.findFirst({
    where: lookId ? eq(s.looks.id, lookId) : eq(s.looks.active, true),
    orderBy: [desc(s.looks.createdAt)],
    with: {
      hotspots: {
        orderBy: [asc(s.hotspots.sortOrder)],
        with: { product: { with: CARD_WITH } },
      },
    },
  })
  if (!look) return null
  return {
    ...look,
    spots: look.hotspots.map((h) => ({ id: h.id, x: h.x, y: h.y, product: toCard(h.product) })),
  }
}

export type StorySlide = { id: string; media: string; mediaType: 'image' | 'video'; caption: string | null; ctaLabel: string | null; href: string | null; durationSec: number }
export type StoryGroup = { name: string; slides: StorySlide[] }

/** Live stories, grouped into circles in the order the owner set. */
export async function getStories(): Promise<StoryGroup[]> {
  const now = new Date()
  const rows = await db.query.stories.findMany({
    where: and(eq(s.stories.active, true), or(isNull(s.stories.expiresAt), gte(s.stories.expiresAt, now))),
    orderBy: [asc(s.stories.sortOrder), asc(s.stories.createdAt)],
  })
  const groups = new Map<string, StorySlide[]>()
  for (const r of rows) {
    const list = groups.get(r.group) ?? []
    list.push({ id: r.id, media: r.media, mediaType: r.mediaType, caption: r.caption, ctaLabel: r.ctaLabel, href: r.href, durationSec: r.durationSec })
    groups.set(r.group, list)
  }
  return [...groups].map(([name, slides]) => ({ name, slides }))
}

/** Every category, in the owner's order. */
export function getCategories() {
  return db.query.categories.findMany({ orderBy: [asc(s.categories.sortOrder), asc(s.categories.name)] })
}

/** Every brand, in the owner's order. */
export function getBrands() {
  return db.query.brands.findMany({ orderBy: [asc(s.brands.sortOrder), asc(s.brands.name)] })
}

/** Live product count and lowest price per category, for the homepage circles. */
export async function getCategoryStats() {
  const rows = await db
    .select({ id: s.products.categoryId, n: count(), from: min(s.products.price) })
    .from(s.products)
    .where(eq(s.products.active, true))
    .groupBy(s.products.categoryId)
  return new Map(rows.filter((r) => r.id).map((r) => [r.id!, { n: r.n, from: r.from ?? 0 }]))
}

/** Products for the admin pickers, labelled with their category name. */
export function getPickItems(activeOnly = false) {
  return db
    .select({ id: s.products.id, name: s.products.name, category: s.categories.name })
    .from(s.products)
    .leftJoin(s.categories, eq(s.categories.id, s.products.categoryId))
    .where(activeOnly ? eq(s.products.active, true) : undefined)
    .orderBy(asc(s.products.name))
}

export const getCategoryBySlug = (slug: string) => db.query.categories.findFirst({ where: eq(s.categories.slug, slug) })
export const getBrandBySlug = (slug: string) => db.query.brands.findFirst({ where: eq(s.brands.slug, slug) })
