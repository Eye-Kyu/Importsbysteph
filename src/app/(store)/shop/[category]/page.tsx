import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { ShopView } from '@/components/store/ShopView'
import { getBrandBySlug, getCategoryBySlug } from '@/lib/queries'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params
  const c = await getCategoryBySlug(category)
  return { title: c?.name ?? 'Shop', description: c?.description ?? undefined }
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>
  searchParams: Promise<{ sort?: string; brand?: string }>
}) {
  const { category } = await params
  const { sort, brand } = await searchParams
  const [c, b] = await Promise.all([getCategoryBySlug(category), brand ? getBrandBySlug(brand) : undefined])
  if (!c) notFound()
  return (
    <Suspense>
      <ShopView category={c} brand={b} sort={sort} />
    </Suspense>
  )
}
