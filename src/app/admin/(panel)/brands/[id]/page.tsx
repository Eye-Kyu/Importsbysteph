import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { deleteBrand } from '@/app/admin/actions'
import { PageHead } from '@/components/admin/AdminShell'
import { BrandForm } from '@/components/admin/BrandForm'
import { DeleteForm } from '@/components/admin/ui'

export default async function EditBrand({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const brand = await db.query.brands.findFirst({ where: eq(schema.brands.id, id) })
  if (!brand) notFound()
  return (
    <>
      <Link href="/admin/brands" className="link-underline mb-4 inline-block text-xs uppercase tracking-[0.14em] text-muted">← Brands</Link>
      <PageHead title={brand.name} sub={`/brand/${brand.slug}`} action={<DeleteForm action={deleteBrand} id={brand.id} />} />
      <BrandForm key={brand.id} brand={brand} />
    </>
  )
}
