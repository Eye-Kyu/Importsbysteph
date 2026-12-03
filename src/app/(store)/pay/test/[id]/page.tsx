import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { CreditCard, Lock } from 'lucide-react'
import { db, schema } from '@/db'
import { cardMode } from '@/lib/card'
import { ksh } from '@/lib/format'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Test card payment', robots: { index: false } }

/**
 * Stands in for Paystack's hosted card page while CARD_MOCK="true". With a real
 * PAYSTACK_SECRET_KEY customers go to Paystack instead and never see this page.
 */
export default async function TestCardPage({ params }: { params: Promise<{ id: string }> }) {
  if (cardMode() !== 'mock') notFound()
  const { id } = await params
  const o = await db.query.orders.findFirst({ where: eq(schema.orders.id, id) })
  if (!o || o.paymentMethod !== 'CARD') notFound()

  return (
    <div className="container-lux flex min-h-[70vh] items-center justify-center py-16">
      <div className="w-full max-w-md rounded-3xl border border-line bg-card p-8 shadow-[0_30px_80px_-40px_rgba(20,16,20,.4)]">
        <span className="mb-6 inline-flex rounded-full bg-accent px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-accent-ink">Test mode · no money moves</span>
        <h1 className="font-display text-4xl">Pay by card</h1>
        <p className="mt-2 text-sm text-muted">
          Order #{o.number} · <strong className="font-medium text-ink">{ksh(o.total)}</strong>
        </p>
        <div className="mt-8 flex flex-col gap-3 text-sm">
          <div className="flex items-center gap-3 rounded-xl border border-line px-4 py-3.5">
            <CreditCard size={18} strokeWidth={1.4} />
            <span className="tabular-nums tracking-[0.12em]">4242 4242 4242 4242</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <span className="rounded-xl border border-line px-4 py-3.5 tabular-nums">12 / 30</span>
            <span className="rounded-xl border border-line px-4 py-3.5 tabular-nums">CVV 123</span>
          </div>
        </div>
        <form action="/api/pay/test" method="post" className="mt-8 flex flex-col gap-3">
          <input type="hidden" name="id" value={o.id} />
          <button name="outcome" value="approve" className="btn btn-solid min-h-14 w-full">
            <Lock size={15} strokeWidth={1.6} /> Pay {ksh(o.total)}
          </button>
          <button name="outcome" value="decline" className="btn btn-line min-h-12 w-full">
            Simulate a declined card
          </button>
        </form>
        <p className="mt-6 text-xs leading-relaxed text-muted">
          Add your Paystack secret key as <code>PAYSTACK_SECRET_KEY</code> to take real Visa and Mastercard payments.
        </p>
      </div>
    </div>
  )
}
