import Link from 'next/link'
import { PageHead } from '@/components/admin/AdminShell'
import { ProductForm } from '@/components/admin/ProductForm'
import { getBrands, getCategories, getPickItems } from '@/lib/queries'

export default async function NewProduct() {
  const [all, categories, brands] = await Promise.all([getPickItems(), getCategories(), getBrands()])
  return (
    <>
      <Link href="/admin/products" className="link-underline mb-4 inline-block text-xs uppercase tracking-[0.14em] text-muted">← Products</Link>
      <PageHead title="New product" />
      <ProductForm all={all} pairings={[]} categories={categories} brands={brands} />
    </>
  )
}
