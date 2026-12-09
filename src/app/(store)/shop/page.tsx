import { Suspense } from 'react'
import { ShopView } from '@/components/store/ShopView'
import { getBrandBySlug } from '@/lib/queries'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Shop all' }

export default async function Shop({ searchParams }: { searchParams: Promise<{ sort?: string; q?: string; brand?: string }> }) {
  const { sort, q, brand } = await searchParams
  const b = brand ? await getBrandBySlug(brand) : undefined
  return (
    <Suspense>
      <ShopView brand={b} sort={sort} q={q} />
    </Suspense>
  )
}
