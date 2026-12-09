import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { deleteCategory } from '@/app/admin/actions'
import { PageHead } from '@/components/admin/AdminShell'
import { CategoryForm } from '@/components/admin/CategoryForm'
import { DeleteForm } from '@/components/admin/ui'

export default async function EditCategory({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const category = await db.query.categories.findFirst({ where: eq(schema.categories.id, id) })
  if (!category) notFound()
  return (
    <>
      <Link href="/admin/categories" className="link-underline mb-4 inline-block text-xs uppercase tracking-[0.14em] text-muted">← Categories</Link>
      <PageHead title={category.name} sub={`/shop/${category.slug}`} action={<DeleteForm action={deleteCategory} id={category.id} />} />
      <CategoryForm key={category.id} category={category} />
    </>
  )
}
