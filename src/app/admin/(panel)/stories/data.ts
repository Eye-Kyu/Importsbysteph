import 'server-only'
import { asc, eq } from 'drizzle-orm'
import { db, schema } from '@/db'

/** Circle names already in use and products to link to, for the story form. */
export async function storyFormData() {
  const [groups, products] = await Promise.all([
    db.selectDistinct({ group: schema.stories.group }).from(schema.stories),
    db.select({ slug: schema.products.slug, name: schema.products.name }).from(schema.products).where(eq(schema.products.active, true)).orderBy(asc(schema.products.name)),
  ])
  return { groups: groups.map((g) => g.group), products }
}
