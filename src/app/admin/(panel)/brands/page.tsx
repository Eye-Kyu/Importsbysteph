import Link from 'next/link'
import { count } from 'drizzle-orm'
import { db, schema } from '@/db'
import { PageHead } from '@/components/admin/AdminShell'
import { getBrands } from '@/lib/queries'

export default async function BrandsAdmin() {
  const [brands, counts] = await Promise.all([
    getBrands(),
    db.select({ id: schema.products.brandId, n: count() }).from(schema.products).groupBy(schema.products.brandId),
  ])
  const n = (id: string) => counts.find((c) => c.id === id)?.n ?? 0
  return (
    <>
      <PageHead
        title="Brands"
        sub="Each brand gets its own page on the store, and clients can filter the Shop by brand."
        action={<Link href="/admin/brands/new" className="btn btn-solid">+ New brand</Link>}
      />
      {brands.length === 0 && <p className="text-sm text-muted">No brands yet. Add your first one, e.g. Rhode.</p>}
      {brands.length > 0 && (
        <ul className="divide-y divide-line border border-line bg-card">
          {brands.map((b) => (
            <li key={b.id}>
              <Link href={`/admin/brands/${b.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-soft md:px-5">
                <span className="h-11 w-16 shrink-0 bg-soft bg-contain bg-center bg-no-repeat" style={b.logo ? { backgroundImage: `url(${b.logo})` } : undefined} />
                <span className="flex-1 text-sm">{b.name} <span className="text-muted">· /brand/{b.slug}</span></span>
                <span className="shrink-0 text-xs text-muted">{n(b.id)} product{n(b.id) === 1 ? '' : 's'}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
