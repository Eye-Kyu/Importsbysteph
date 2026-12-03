import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { ShopView } from '@/components/store/ShopView'
import { CATEGORY_LABEL, CATEGORY_SLUG } from '@/lib/format'
import type { Category } from '@/db/schema'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params
  const c = CATEGORY_SLUG[category]
  return { title: c ? CATEGORY_LABEL[c] : 'Shop' }
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>
  searchParams: Promise<{ sort?: string }>
}) {
  const { category } = await params
  const c = CATEGORY_SLUG[category] as Category | undefined
  if (!c) notFound()
  const { sort } = await searchParams
  return (
    <Suspense>
      <ShopView category={c} sort={sort} />
    </Suspense>
  )
}
