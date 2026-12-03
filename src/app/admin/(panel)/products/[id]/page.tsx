import Link from 'next/link'
import { notFound } from 'next/navigation'
import { asc, eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { deleteProduct } from '@/app/admin/actions'
import { PageHead } from '@/components/admin/AdminShell'
import { ProductForm } from '@/components/admin/ProductForm'

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [product, all, pairs] = await Promise.all([
    db.query.products.findFirst({ where: eq(schema.products.id, id), with: { variants: true } }),
    db.select({ id: schema.products.id, name: schema.products.name, category: schema.products.category }).from(schema.products).orderBy(asc(schema.products.name)),
    db.select().from(schema.pairings).where(eq(schema.pairings.fromId, id)).orderBy(asc(schema.pairings.sortOrder)),
  ])
  if (!product) notFound()
  return (
    <>
      <Link href="/admin/products" className="link-underline mb-4 inline-block text-xs uppercase tracking-[0.14em] text-muted">← Products</Link>
      <PageHead
        title={product.name}
        action={
          <div className="flex gap-3">
            <a href={`/product/${product.slug}`} target="_blank" className="btn btn-line min-h-11">View on store</a>
            {product.active && (
              <form action={deleteProduct}>
                <input type="hidden" name="id" value={product.id} />
                <button className="btn min-h-11 text-muted hover:text-accent-text">Archive</button>
              </form>
            )}
          </div>
        }
      />
      <ProductForm product={product} all={all} pairings={pairs.map((p) => p.toId)} />
    </>
  )
}
