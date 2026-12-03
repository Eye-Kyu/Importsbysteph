import { NextResponse } from 'next/server'
import { settleTestCard } from '@/lib/card'

/** Test mode only (CARD_MOCK="true"): approve or decline a simulated card payment. */
export async function POST(req: Request) {
  const f = await req.formData()
  const id = String(f.get('id') ?? '')
  const ok = await settleTestCard(id, f.get('outcome') === 'approve')
  if (!ok) return NextResponse.json({ error: 'Not available' }, { status: 404 })
  return NextResponse.redirect(new URL(`/order/${id}`, req.url), 303)
}
