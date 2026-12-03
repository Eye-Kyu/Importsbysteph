import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { markOrderFailed, markOrderPaid } from '@/lib/orders'

type Item = { Name: string; Value?: string | number }

/** Safaricom posts the STK result here. Always answer 200 so they don't retry forever. */
export async function POST(req: Request) {
  const token = new URL(req.url).searchParams.get('token')
  if (process.env.MPESA_CALLBACK_TOKEN && token !== process.env.MPESA_CALLBACK_TOKEN) {
    return NextResponse.json({ ResultCode: 1, ResultDesc: 'Rejected' }, { status: 401 })
  }
  const body = await req.json().catch(() => null)
  const cb = body?.Body?.stkCallback
  if (!cb?.CheckoutRequestID) return NextResponse.json({ ResultCode: 0, ResultDesc: 'Ignored' })

  const o = await db.query.orders.findFirst({ where: eq(schema.orders.mpesaCheckoutRequestId, cb.CheckoutRequestID) })
  if (!o) return NextResponse.json({ ResultCode: 0, ResultDesc: 'Unknown request' })

  if (Number(cb.ResultCode) === 0) {
    const items: Item[] = cb.CallbackMetadata?.Item ?? []
    const receipt = items.find((i) => i.Name === 'MpesaReceiptNumber')?.Value
    const amount = Number(items.find((i) => i.Name === 'Amount')?.Value ?? 0)
    if (amount && amount < o.total) {
      await markOrderFailed(o.id, `Underpaid: received ${amount}`)
    } else {
      await markOrderPaid(o.id, receipt ? String(receipt) : null, cb.ResultDesc)
    }
  } else {
    await markOrderFailed(o.id, cb.ResultDesc ?? 'Payment not completed')
  }
  return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted' })
}
