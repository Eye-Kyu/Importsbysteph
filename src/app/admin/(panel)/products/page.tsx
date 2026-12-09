import Link from 'next/link'
import { asc, desc } from 'drizzle-orm'
import clsx from 'clsx'
import { db, schema } from '@/db'
import { PageHead } from '@/components/admin/AdminShell'
import { ksh } from '@/lib/format'
import { mainImage } from '@/lib/product-images'
import { getSettings } from '@/lib/settings'

export default async function Products({ searchParams }: { searchParams: Promise<{ archived?: string }> }) {
  const { archived } = await searchParams
  const [rows, settings] = await Promise.all([
    db.query.products.findMany({ orderBy: [desc(schema.products.active), asc(schema.products.categoryId), asc(schema.products.sortOrder)], with: { variants: true, category: true, brand: true } }),
    getSettings(),
  ])
  const list = rows.filter((p) => (archived ? !p.active : p.active))
  return (
    <>
      <PageHead
        title="Products"
        sub={`${rows.filter((p) => p.active).length} live · stock updates instantly on the store`}
        action={<Link href="/admin/products/new" className="btn btn-solid">+ New product</Link>}
      />
      <div className="mb-4 flex gap-2 text-[13px]">
        <Link href="/admin/products" className={clsx('flex h-10 items-center border px-4', !archived ? 'border-ink bg-ink text-bg' : 'border-line bg-card')}>Live</Link>
        <Link href="/admin/products?archived=1" className={clsx('flex h-10 items-center border px-4', archived ? 'border-ink bg-ink text-bg' : 'border-line bg-card')}>Archived</Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        {list.map((p) => {
          const stock = p.variants.reduce((n, v) => n + v.stock, 0)
          const low = p.variants.filter((v) => v.stock <= settings.lowStockThreshold).length
          return (
            <Link key={p.id} href={`/admin/products/${p.id}`} className="flex items-center gap-4 border border-line bg-card p-3 transition-colors hover:border-ink md:p-4">
              <span className="h-20 w-16 shrink-0 bg-photo bg-cover bg-center" style={mainImage(p) ? { backgroundImage: `url(${mainImage(p)})` } : undefined} />
              <span className="flex min-w-0 flex-1 flex-col gap-1 lg:flex-row lg:items-center lg:gap-6">
                <span className="flex min-w-0 flex-col lg:w-72">
                  <span className="truncate font-display text-xl">{p.name}</span>
                  <span className="text-xs text-muted">{[p.brand?.name, p.category?.name ?? 'No category', p.badge].filter(Boolean).join(' · ')}</span>
                </span>
                <span className="text-sm tabular-nums lg:w-28">{ksh(p.price)}</span>
                <span className="text-xs text-muted lg:w-40">{p.variants.length} variants · {stock} in stock</span>
                {low > 0 && <span className="text-xs text-accent-text">{low} running low</span>}
              </span>
            </Link>
          )
        })}
      </div>
    </>
  )
}
