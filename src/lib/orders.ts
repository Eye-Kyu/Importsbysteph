import 'server-only'
import { and, eq, sql } from 'drizzle-orm'
import { after } from 'next/server'
import { db, schema } from '@/db'
import { notifyOrderPaid } from './whatsapp'

const s = schema

/** Idempotent: only the first call for a pending order takes effect. */
export async function markOrderPaid(orderId: string, receipt: string | null, desc?: string) {
  const paid = await db.transaction(async (tx) => {
    const [o] = await tx
      .update(s.orders)
      .set({ status: 'PAID', paidAt: new Date(), mpesaReceipt: receipt, mpesaResultDesc: desc ?? 'Paid' })
      .where(and(eq(s.orders.id, orderId), eq(s.orders.status, 'PENDING_PAYMENT')))
      .returning({ id: s.orders.id })
    if (!o) return false
    const items = await tx.select().from(s.orderItems).where(eq(s.orderItems.orderId, orderId))
    for (const it of items) {
      if (!it.variantId) continue
      await tx
        .update(s.variants)
        .set({ stock: sql`GREATEST(${s.variants.stock} - ${it.qty}, 0)` })
        .where(eq(s.variants.id, it.variantId))
    }
    return true
  })
  // Thank-you to the client + sale alert to Steph, once, after the response is sent.
  if (paid) {
    try {
      after(() => notifyOrderPaid(orderId))
    } catch {
      void notifyOrderPaid(orderId)
    }
  }
  return paid
}

export async function markOrderFailed(orderId: string, desc: string) {
  await db
    .update(s.orders)
    .set({ status: 'FAILED', mpesaResultDesc: desc })
    .where(and(eq(s.orders.id, orderId), eq(s.orders.status, 'PENDING_PAYMENT')))
}
