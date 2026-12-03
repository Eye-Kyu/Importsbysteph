import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { mpesaMock, stkQuery } from '@/lib/mpesa'
import { markOrderFailed, markOrderPaid } from '@/lib/orders'
import { normalizePhone } from '@/lib/format'
import { startCardPayment, syncCardOrder } from '@/lib/card'

export const dynamic = 'force-dynamic'

/** Polled by the checkout while the customer confirms on their phone. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  let o = await db.query.orders.findFirst({ where: eq(schema.orders.id, id) })
  if (!o) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  if (o.paymentMethod === 'CARD') {
    await syncCardOrder(o)
    o = (await db.query.orders.findFirst({ where: eq(schema.orders.id, id) }))!
  } else if (o.status === 'PENDING_PAYMENT' && o.mpesaCheckoutRequestId && o.stkSentAt) {
    const age = Date.now() - o.stkSentAt.getTime()
    if (mpesaMock()) {
      // Simulated customer: confirms after ~5 seconds
      if (age > 5000) await markOrderPaid(o.id, 'MOCK' + String(o.number).padStart(6, '0'), 'Mock payment')
    } else if (age > 20_000) {
      // Callback hasn't arrived yet — ask Daraja directly (rate-friendly: only after 20 s)
      try {
        const q = await stkQuery(o.mpesaCheckoutRequestId)
        if (q.state === 'paid') await markOrderPaid(o.id, null, q.desc)
        if (q.state === 'failed') await markOrderFailed(o.id, q.desc ?? 'Payment not completed')
      } catch (e) {
        console.error('STK query failed', e)
      }
    }
    if (age > 3 * 60_000) await markOrderFailed(o.id, 'Timed out waiting for M-Pesa')
    o = (await db.query.orders.findFirst({ where: eq(schema.orders.id, id) }))!
  }

  return NextResponse.json({ status: o.status, number: o.number, receipt: o.mpesaReceipt, message: o.mpesaResultDesc })
}

/** Retry the STK push for a failed order (customer pressed "Try again"). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const o = await db.query.orders.findFirst({ where: eq(schema.orders.id, id) })
  if (!o || !['FAILED', 'PENDING_PAYMENT'].includes(o.status)) return NextResponse.json({ error: 'Cannot retry' }, { status: 400 })
  // Card: open a fresh payment page (each attempt gets a new reference).
  if (o.paymentMethod === 'CARD') {
    if (!o.email) return NextResponse.json({ error: 'No email on this order' }, { status: 400 })
    try {
      await db.update(schema.orders).set({ status: 'PENDING_PAYMENT' }).where(eq(schema.orders.id, o.id))
      const redirect = await startCardPayment({ id: o.id, number: o.number, email: o.email, total: o.total })
      return NextResponse.json({ ok: true, redirect })
    } catch {
      return NextResponse.json({ error: 'We couldn’t open the card payment page just now.' }, { status: 502 })
    }
  }
  const phone = body.phone ? normalizePhone(String(body.phone)) : o.phone
  if (!phone) return NextResponse.json({ error: 'Invalid phone' }, { status: 400 })
  const { stkPush } = await import('@/lib/mpesa')
  try {
    const stk = await stkPush({ phone, amount: o.total, reference: `IBS${o.number}`, description: 'Imports by Steph' })
    await db
      .update(schema.orders)
      .set({ status: 'PENDING_PAYMENT', phone, mpesaCheckoutRequestId: stk.checkoutRequestId, mpesaMerchantRequestId: stk.merchantRequestId, stkSentAt: new Date(), mpesaResultDesc: null })
      .where(eq(schema.orders.id, o.id))
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'We couldn’t reach M-Pesa just now.' }, { status: 502 })
  }
}
