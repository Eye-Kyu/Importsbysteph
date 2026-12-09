import { NextResponse } from 'next/server'
import { inArray, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db, schema } from '@/db'
import { normalizePhone } from '@/lib/format'
import { mpesaMock, stkPush } from '@/lib/mpesa'
import { cardMode, startCardPayment } from '@/lib/card'
import { rateLimit } from '@/lib/rate-limit'
import { getSettings } from '@/lib/settings'

const Body = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().max(20),
  email: z.union([z.email(), z.literal('')]).optional(),
  delivery: z.string(),
  address: z.string().trim().max(300).default(''),
  giftWrap: z.boolean().default(false),
  giftNote: z.string().max(240).optional(),
  heardFrom: z.string().trim().max(60).optional(),
  payment: z.enum(['MPESA', 'CARD']).default('MPESA'),
  items: z.array(z.object({ variantId: z.string(), qty: z.number().int().min(1).max(10) })).min(1).max(30),
})

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local'
  if (!rateLimit(`order:${ip}`, 8, 10 * 60_000)) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a few minutes.' }, { status: 429 })
  }
  const parsed = Body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Please check your details and try again.' }, { status: 400 })
  const b = parsed.data

  const phone = normalizePhone(b.phone)
  if (!phone) return NextResponse.json({ error: 'Enter a Kenyan mobile number like 0712 345 678.', field: 'phone' }, { status: 400 })

  const settings = await getSettings()
  const delivery = settings.delivery.find((d) => d.id === b.delivery)
  if (!delivery) return NextResponse.json({ error: 'Choose a delivery option.' }, { status: 400 })
  if (delivery.id !== 'pickup' && b.address.length < 4) {
    return NextResponse.json({ error: 'Add a delivery address.', field: 'address' }, { status: 400 })
  }
  if (b.payment === 'CARD') {
    if (cardMode() === 'off') return NextResponse.json({ error: 'Card payments are coming soon. Please pay with M-Pesa.' }, { status: 400 })
    if (!b.email) return NextResponse.json({ error: 'Add your email. Your card receipt is sent there.', field: 'email' }, { status: 400 })
  }

  // Prices and stock always come from the database, never the browser.
  const ids = [...new Set(b.items.map((i) => i.variantId))]
  const rows = await db.query.variants.findMany({ where: inArray(schema.variants.id, ids), with: { product: true } })
  const lines: { variantId: string; productId: string; name: string; colour: string; size: string; price: number; qty: number }[] = []
  for (const it of b.items) {
    const v = rows.find((r) => r.id === it.variantId)
    if (!v || !v.product.active) return NextResponse.json({ error: 'An item in your bag is no longer available.' }, { status: 409 })
    if (v.stock < it.qty) {
      return NextResponse.json(
        { error: v.stock === 0 ? `${v.product.name} (${v.size}) just sold out.` : `Only ${v.stock} left of ${v.product.name} (${v.size}).`, variantId: v.id, stock: v.stock },
        { status: 409 },
      )
    }
    lines.push({ variantId: v.id, productId: v.productId, name: v.product.name, colour: v.colour, size: v.size, price: v.price ?? v.product.price, qty: it.qty })
  }
  const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0)
  const total = subtotal + delivery.fee

  const order = await db.transaction(async (tx) => {
    const [o] = await tx
      .insert(schema.orders)
      .values({
        customerName: b.name,
        phone,
        email: b.email || null,
        deliveryMethod: delivery.id,
        address: delivery.id === 'pickup' ? 'Pick up from Imports by Steph' : b.address,
        deliveryFee: delivery.fee,
        subtotal,
        total,
        giftWrap: b.giftWrap,
        giftNote: b.giftNote || null,
        heardFrom: b.heardFrom || null,
        paymentMethod: b.payment,
      })
      .returning()
    await tx.insert(schema.orderItems).values(lines.map((l) => ({ ...l, orderId: o.id })))
    return o
  })

  if (b.payment === 'CARD') {
    try {
      const redirect = await startCardPayment({ id: order.id, number: order.number, email: b.email!, total })
      return NextResponse.json({ id: order.id, number: order.number, total, redirect })
    } catch (e) {
      console.error('Card payment start failed', e)
      await db.update(schema.orders).set({ status: 'FAILED', mpesaResultDesc: String((e as Error).message) }).where(eq(schema.orders.id, order.id))
      return NextResponse.json({ error: 'We couldn’t open the card payment page just now. Please try again, or pay with M-Pesa.' }, { status: 502 })
    }
  }

  try {
    const stk = await stkPush({ phone, amount: total, reference: `IBS${order.number}`, description: 'Imports by Steph' })
    await db
      .update(schema.orders)
      .set({ mpesaCheckoutRequestId: stk.checkoutRequestId, mpesaMerchantRequestId: stk.merchantRequestId, stkSentAt: new Date() })
      .where(eq(schema.orders.id, order.id))
    return NextResponse.json({ id: order.id, number: order.number, total, mock: mpesaMock() })
  } catch (e) {
    console.error('STK push failed', e)
    await db.update(schema.orders).set({ status: 'FAILED', mpesaResultDesc: String((e as Error).message) }).where(eq(schema.orders.id, order.id))
    return NextResponse.json({ error: 'We couldn’t reach M-Pesa just now. Please try again in a moment.' }, { status: 502 })
  }
}
