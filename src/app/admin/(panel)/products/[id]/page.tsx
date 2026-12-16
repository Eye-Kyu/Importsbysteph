import Link from 'next/link'
import { notFound } from 'next/navigation'
import { asc, eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { archiveProduct, deleteProductPermanently, restoreProduct } from '@/app/admin/actions'
import { DeleteForm } from '@/components/admin/ui'
import { PageHead } from '@/components/admin/AdminShell'
import { ProductForm } from '@/components/admin/ProductForm'
import { getBrands, getCategories } from '@/lib/queries'

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [product, categories, brands] = await Promise.all([
    db.query.products.findFirst({ where: eq(schema.products.id, id), with: { variants: true } }),
    getCategories(),
    getBrands(),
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
            {product.active ? (
              <form action={archiveProduct}>
                <input type="hidden" name="id" value={product.id} />
                <button className="btn min-h-11 text-muted hover:text-accent-text">Archive</button>
              </form>
            ) : (
              <>
                <form action={restoreProduct}>
                  <input type="hidden" name="id" value={product.id} />
                  <button className="btn btn-line min-h-11">Restore</button>
                </form>
                <DeleteForm
                  action={deleteProductPermanently}
                  id={product.id}
                  label="Delete permanently"
                  confirmText={`Delete “${product.name}” for good? This can’t be undone. Past orders keep their item details.`}
                />
              </>
            )}
          </div>
        }
      />
      <ProductForm product={product} categories={categories} brands={brands} />
    </>
  )
}
