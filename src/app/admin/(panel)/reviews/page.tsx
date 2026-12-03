import { asc, desc, eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { setReview } from '@/app/admin/actions'
import { PageHead } from '@/components/admin/AdminShell'
import { ReviewForm } from '@/components/admin/ReviewForm'

export default async function Reviews() {
  const [rows, products] = await Promise.all([
    db.query.reviews.findMany({ orderBy: [desc(schema.reviews.createdAt)], with: { product: { columns: { name: true } } } }),
    db.select({ id: schema.products.id, name: schema.products.name }).from(schema.products).where(eq(schema.products.active, true)).orderBy(asc(schema.products.name)),
  ])
  return (
    <>
      <PageHead title="Reviews" sub="Real words from real customers. They show on the homepage and product pages." />
      <ReviewForm products={products} />
      <ul className="mt-6 grid gap-3">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-col gap-3 border border-line bg-card p-5 md:flex-row md:items-center">
            <div className="flex flex-1 flex-col gap-1">
              <p className="font-display text-xl italic">“{r.body}”</p>
              <span className="text-xs text-muted">{r.name} · {r.product.name}{r.approved ? '' : ' · Hidden'}</span>
            </div>
            <div className="flex gap-2">
              <form action={setReview}>
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="op" value={r.approved ? 'hide' : 'approve'} />
                <button className="btn btn-line min-h-10 px-4">{r.approved ? 'Hide' : 'Show'}</button>
              </form>
              <form action={setReview}>
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="op" value="delete" />
                <button className="btn min-h-10 px-4 text-muted hover:text-accent-text">Delete</button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
