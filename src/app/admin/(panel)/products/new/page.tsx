import Link from 'next/link'
import { asc } from 'drizzle-orm'
import { db, schema } from '@/db'
import { PageHead } from '@/components/admin/AdminShell'
import { ProductForm } from '@/components/admin/ProductForm'

export default async function NewProduct() {
  const all = await db.select({ id: schema.products.id, name: schema.products.name, category: schema.products.category }).from(schema.products).orderBy(asc(schema.products.name))
  return (
    <>
      <Link href="/admin/products" className="link-underline mb-4 inline-block text-xs uppercase tracking-[0.14em] text-muted">← Products</Link>
      <PageHead title="New product" />
      <ProductForm all={all} pairings={[]} />
    </>
  )
}
