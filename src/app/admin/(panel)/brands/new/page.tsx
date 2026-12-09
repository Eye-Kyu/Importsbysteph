import Link from 'next/link'
import { PageHead } from '@/components/admin/AdminShell'
import { BrandForm } from '@/components/admin/BrandForm'

export default function NewBrand() {
  return (
    <>
      <Link href="/admin/brands" className="link-underline mb-4 inline-block text-xs uppercase tracking-[0.14em] text-muted">← Brands</Link>
      <PageHead title="New brand" />
      <BrandForm />
    </>
  )
}
