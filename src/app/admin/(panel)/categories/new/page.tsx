import Link from 'next/link'
import { PageHead } from '@/components/admin/AdminShell'
import { CategoryForm } from '@/components/admin/CategoryForm'

export default function NewCategory() {
  return (
    <>
      <Link href="/admin/categories" className="link-underline mb-4 inline-block text-xs uppercase tracking-[0.14em] text-muted">← Categories</Link>
      <PageHead title="New category" />
      <CategoryForm />
    </>
  )
}
