import 'server-only'
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { markOrderFailed, markOrderPaid } from './orders'

/**
 * Card payments through Paystack (Visa, Mastercard; settles in KES).
 * Docs: https://paystack.com/docs/payments/accept-payments/
 *
 *  - live:  PAYSTACK_SECRET_KEY is set. The customer pays on Paystack's hosted page and is
 *           sent back to /order/:id. A webhook (/api/paystack/webhook) and a verify call
 *           on return both confirm the payment; whichever lands first marks the order paid.
 *  - mock:  CARD_MOCK="true" and no key. A built-in test page (/pay/test/:id) lets you
 *           approve or decline, so the full flow can be tried without an account.
 *  - off:   neither. The card option shows as "Coming soon".
 */
export type CardMode = 'live' | 'mock' | 'off'
// Test mode is never allowed in a production build, so a live site can't be "paid" with the test page.
export const cardMode = (): CardMode =>
  process.env.PAYSTACK_SECRET_KEY ? 'live' : process.env.CARD_MOCK === 'true' && process.env.NODE_ENV !== 'production' ? 'mock' : 'off'

const API = 'https://api.paystack.co'
const key = () => process.env.PAYSTACK_SECRET_KEY ?? ''
const site = () => (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')

/** Starts a card payment and returns the page to send the customer to. */
export async function startCardPayment(o: { id: string; number: number; email: string; total: number }) {
  const reference = `IBS${o.number}-${randomBytes(4).toString('hex')}`
  await db.update(schema.orders).set({ paymentReference: reference, stkSentAt: new Date(), mpesaResultDesc: null }).where(eq(schema.orders.id, o.id))

  if (cardMode() === 'mock') return `/pay/test/${o.id}`

  const res = await fetch(`${API}/transaction/initialize`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: o.email,
      amount: o.total * 100, // KES in cents
      currency: 'KES',
      reference,
      channels: ['card'],
      callback_url: `${site()}/order/${o.id}`,
      metadata: { orderId: o.id, orderNumber: o.number },
    }),
    cache: 'no-store',
  })
  const j = (await res.json().catch(() => ({}))) as { status?: boolean; message?: string; data?: { authorization_url: string } }
  if (!res.ok || !j.status || !j.data) throw new Error(j.message ?? `Paystack error (${res.status})`)
  return j.data.authorization_url
}

type Verify = { state: 'paid' | 'failed' | 'pending'; receipt?: string; desc?: string }

async function verify(reference: string, total: number): Promise<Verify> {
  const res = await fetch(`${API}/transaction/verify/${encodeURIComponent(reference)}`, { headers: { Authorization: `Bearer ${key()}` }, cache: 'no-store' })
  const j = (await res.json().catch(() => ({}))) as {
    data?: { status: string; amount: number; currency: string; gateway_response?: string; authorization?: { brand?: string; last4?: string } }
  }
  const d = j.data
  if (!d) return { state: 'pending' }
  if (d.status === 'success') {
    // Never trust the amount from the browser: it must match the order total.
    if (d.currency !== 'KES' || d.amount < total * 100) return { state: 'failed', desc: 'Amount paid did not match the order total' }
    const card = [d.authorization?.brand, d.authorization?.last4 && `•••• ${d.authorization.last4}`].filter(Boolean).join(' ')
    return { state: 'paid', receipt: reference, desc: card ? `Card ${card}` : 'Card payment' }
  }
  if (d.status === 'failed' || d.status === 'reversed') return { state: 'failed', desc: d.gateway_response ?? 'The card payment was declined' }
  return { state: 'pending', desc: d.gateway_response }
}

/** Called when the customer lands back on the order page, and by the checkout poller. */
export async function syncCardOrder(o: { id: string; status: string; paymentMethod: string; paymentReference: string | null; total: number; stkSentAt: Date | null }) {
  if (o.paymentMethod !== 'CARD' || o.status !== 'PENDING_PAYMENT' || !o.paymentReference || cardMode() !== 'live') return
  try {
    const v = await verify(o.paymentReference, o.total)
    if (v.state === 'paid') await markOrderPaid(o.id, v.receipt ?? null, v.desc)
    else if (v.state === 'failed') await markOrderFailed(o.id, v.desc ?? 'The card payment was not completed')
    else if (o.stkSentAt && Date.now() - o.stkSentAt.getTime() > 60 * 60_000) await markOrderFailed(o.id, 'The card payment was not completed')
  } catch (e) {
    console.error('Paystack verify failed', e)
  }
}

/** Webhook: confirm the signature, then mark the matching order paid. */
export async function handleCardWebhook(raw: string, signature: string | null) {
  if (!key() || !signature) return false
  const expected = createHmac('sha512', key()).update(raw).digest('hex')
  const a = Buffer.from(expected)
  const b = Buffer.from(signature)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false
  const evt = JSON.parse(raw) as { event: string; data?: { reference?: string } }
  if (evt.event !== 'charge.success' || !evt.data?.reference) return true
  const o = await db.query.orders.findFirst({ where: and(eq(schema.orders.paymentReference, evt.data.reference), eq(schema.orders.paymentMethod, 'CARD')) })
  // Re-verify with the API rather than trusting the payload's amount.
  if (o) await syncCardOrder(o)
  return true
}

/** Test mode only: the customer pressed Approve or Decline on /pay/test/:id. */
export async function settleTestCard(orderId: string, approve: boolean) {
  if (cardMode() !== 'mock') return false
  const o = await db.query.orders.findFirst({ where: eq(schema.orders.id, orderId) })
  if (!o || o.paymentMethod !== 'CARD' || o.status !== 'PENDING_PAYMENT') return false
  if (approve) await markOrderPaid(o.id, o.paymentReference, 'Test card Visa •••• 4242')
  else await markOrderFailed(o.id, 'The test card was declined')
  return true
}
