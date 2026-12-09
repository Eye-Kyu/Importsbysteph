import Link from 'next/link'
import { PageHead } from '@/components/admin/AdminShell'
import { ProductForm } from '@/components/admin/ProductForm'
import { getBrands, getCategories } from '@/lib/queries'

export default async function NewProduct() {
  const [categories, brands] = await Promise.all([getCategories(), getBrands()])
  return (
    <>
      <Link href="/admin/products" className="link-underline mb-4 inline-block text-xs uppercase tracking-[0.14em] text-muted">← Products</Link>
      <PageHead title="New product" />
      <ProductForm categories={categories} brands={brands} />
    </>
  )
}
