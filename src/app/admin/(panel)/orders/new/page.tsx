import Link from 'next/link'
import { asc, eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { mainImage } from '@/lib/product-images'
import { PageHead } from '@/components/admin/AdminShell'
import { SaleForm, type SaleProduct } from '@/components/admin/SaleForm'

export const dynamic = 'force-dynamic'

export default async function NewSale() {
  const rows = await db.query.products.findMany({
    where: eq(schema.products.active, true),
    orderBy: [asc(schema.products.name)],
    with: { variants: true },
  })
  const products: SaleProduct[] = rows
    .filter((p) => p.variants.length)
    .map((p) => ({
      id: p.id,
      name: p.name,
      image: mainImage(p),
      variants: p.variants
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((v) => ({ id: v.id, colour: v.colour, colourHex: v.colourHex, size: v.size, stock: v.stock, price: v.price ?? p.price })),
    }))
  return (
    <>
      <Link href="/admin/orders" className="link-underline mb-4 inline-block text-xs uppercase tracking-[0.14em] text-muted">
        ← Orders
      </Link>
      <PageHead title="In-store sale" sub="For a client buying in person. The sale is saved as paid and the stock comes off straight away." />
      <SaleForm products={products} />
    </>
  )
}
