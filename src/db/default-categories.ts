import { sql } from 'drizzle-orm'
import { db, schema } from './index'
import type { CategoryType } from './schema'

/**
 * The store's original six categories. Their ids are the old enum values, so existing
 * products map straight across (products.category_id = products.category).
 */
export const DEFAULT_CATEGORIES: { id: string; slug: string; name: string; type: CategoryType; tagline: string; description: string; showOnHome: boolean }[] = [
  { id: 'LIPSTICK', slug: 'lipstick', name: 'Lipsticks', type: 'colour', tagline: 'Bold colour', showOnHome: true, description: 'Velvet mattes and creamy satins, in nudes made for melanin and reds that mean business.' },
  { id: 'LIP_GLOSS', slug: 'lip-gloss', name: 'Lip Gloss', type: 'colour', tagline: 'Glass shine', showOnHome: true, description: 'Glass shine, juicy shimmer and never sticky. Wear alone or over your favourite liner.' },
  { id: 'LIP_LINER', slug: 'lip-liner', name: 'Lip Liners', type: 'liner', tagline: 'Define', showOnHome: true, description: 'Creamy, long-wear liners to define, overline and make any gloss a whole look.' },
  { id: 'LIP_OIL', slug: 'lip-oil', name: 'Lip Oils', type: 'colour', tagline: 'Soft flush', showOnHome: false, description: 'Tinted, nourishing oils that leave a soft, glossy flush.' },
  { id: 'LIP_CARE', slug: 'lip-care', name: 'Lip Care', type: 'care', tagline: 'Nourish', showOnHome: true, description: 'Scrubs, masks and balms for soft, smooth lips under every look.' },
  { id: 'BUNDLE', slug: 'bundles', name: 'Bundles', type: 'bundle', tagline: 'Save more', showOnHome: true, description: 'Liner + gloss combos and sets, priced to save you more than buying alone.' },
]

/** Idempotent: adds the default categories to an empty table and links products that still only have the old column. */
export async function ensureCategories() {
  const s = schema
  const existing = await db.select({ id: s.categories.id }).from(s.categories).limit(1)
  if (!existing.length) {
    await db.insert(s.categories).values(DEFAULT_CATEGORIES.map((c, i) => ({ ...c, sortOrder: i })))
    console.log(`Added ${DEFAULT_CATEGORIES.length} categories.`)
  }
  const linked = await db.execute(sql`
    UPDATE products SET category_id = category::text
    WHERE category_id IS NULL AND category IS NOT NULL
      AND EXISTS (SELECT 1 FROM categories c WHERE c.id = products.category::text)`)
  if (linked.rowCount) console.log(`Linked ${linked.rowCount} products to their category.`)
}
