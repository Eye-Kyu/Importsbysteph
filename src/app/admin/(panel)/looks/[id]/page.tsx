import Link from 'next/link'
import { notFound } from 'next/navigation'
import { asc, eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { deleteLook } from '@/app/admin/actions'
import { PageHead } from '@/components/admin/AdminShell'
import { LookForm } from '@/components/admin/LookForm'

export default async function EditLook({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [look, all] = await Promise.all([
    db.query.looks.findFirst({ where: eq(schema.looks.id, id), with: { hotspots: { orderBy: [asc(schema.hotspots.sortOrder)] } } }),
    db.select({ id: schema.products.id, name: schema.products.name }).from(schema.products).where(eq(schema.products.active, true)).orderBy(asc(schema.products.name)),
  ])
  if (!look) notFound()
  return (
    <>
      <Link href="/admin/looks" className="link-underline mb-4 inline-block text-xs uppercase tracking-[0.14em] text-muted">← Lookbooks</Link>
      <PageHead
        title={look.title}
        action={
          <form action={deleteLook}>
            <input type="hidden" name="id" value={look.id} />
            <button className="btn min-h-11 text-muted hover:text-accent-text">Delete</button>
          </form>
        }
      />
      <LookForm look={look} all={all} />
    </>
  )
}
