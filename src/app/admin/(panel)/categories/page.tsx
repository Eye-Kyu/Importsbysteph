import Link from 'next/link'
import { count, eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { PageHead } from '@/components/admin/AdminShell'
import { getCategories } from '@/lib/queries'
import { CATEGORY_TYPE_LABEL } from '@/lib/format'

export default async function CategoriesAdmin() {
  const [cats, counts] = await Promise.all([
    getCategories(),
    db.select({ id: schema.products.categoryId, n: count() }).from(schema.products).where(eq(schema.products.active, true)).groupBy(schema.products.categoryId),
  ])
  const n = (id: string) => counts.find((c) => c.id === id)?.n ?? 0
  return (
    <>
      <PageHead
        title="Categories"
        sub="What clients browse by: the menu, the Shop page and the homepage circles all follow this list."
        action={<Link href="/admin/categories/new" className="btn btn-solid">+ New category</Link>}
      />
      {cats.length === 0 && <p className="text-sm text-muted">No categories yet. Add your first one.</p>}
      <ul className="divide-y divide-line border border-line bg-card">
        {cats.map((c) => (
          <li key={c.id}>
            <Link href={`/admin/categories/${c.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-soft md:px-5">
              <span className="h-11 w-11 shrink-0 rounded-full bg-photo bg-cover bg-center" style={c.image ? { backgroundImage: `url(${c.image})` } : undefined} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm">{c.name} <span className="text-muted">· /shop/{c.slug}</span></span>
                <span className="truncate text-xs text-muted">{CATEGORY_TYPE_LABEL[c.type]?.split(':')[0].split(' (')[0]}{c.showOnHome ? ' · on homepage' : ''}</span>
              </span>
              <span className="shrink-0 text-xs text-muted">{n(c.id)} live product{n(c.id) === 1 ? '' : 's'}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
