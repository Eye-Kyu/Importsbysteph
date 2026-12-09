import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { ShopView } from '@/components/store/ShopView'
import { getBrandBySlug, getCategoryBySlug } from '@/lib/queries'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const b = await getBrandBySlug(slug)
  return { title: b?.name ?? 'Brand', description: b?.description ?? undefined }
}

export default async function BrandPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ sort?: string; category?: string }>
}) {
  const { slug } = await params
  const { sort, category } = await searchParams
  const [b, c] = await Promise.all([getBrandBySlug(slug), category ? getCategoryBySlug(category) : undefined])
  if (!b) notFound()
  return (
    <Suspense>
      <ShopView brand={b} category={c} brandPage sort={sort} />
    </Suspense>
  )
}
