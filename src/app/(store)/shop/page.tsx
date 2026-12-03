import { Suspense } from 'react'
import { ShopView } from '@/components/store/ShopView'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Shop all lips' }

export default async function Shop({ searchParams }: { searchParams: Promise<{ sort?: string; q?: string }> }) {
  const { sort, q } = await searchParams
  return (
    <Suspense>
      <ShopView sort={sort} q={q} />
    </Suspense>
  )
}
