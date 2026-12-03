import { NextResponse } from 'next/server'
import { getProducts } from '@/lib/queries'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get('ids') ?? '').split(',').filter(Boolean).slice(0, 60)
  const items = await getProducts({ ids })
  return NextResponse.json({ items })
}
