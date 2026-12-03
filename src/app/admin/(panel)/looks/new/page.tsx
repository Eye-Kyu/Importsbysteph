import Link from 'next/link'
import { asc, eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { PageHead } from '@/components/admin/AdminShell'
import { LookForm } from '@/components/admin/LookForm'

export default async function NewLook() {
  const all = await db.select({ id: schema.products.id, name: schema.products.name }).from(schema.products).where(eq(schema.products.active, true)).orderBy(asc(schema.products.name))
  return (
    <>
      <Link href="/admin/looks" className="link-underline mb-4 inline-block text-xs uppercase tracking-[0.14em] text-muted">← Lookbooks</Link>
      <PageHead title="New look" />
      <LookForm all={all} />
    </>
  )
}
