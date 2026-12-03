import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { Reveal } from '@/components/motion/Reveal'
import { ksh, prettyPhone } from '@/lib/format'
import { getSettings } from '@/lib/settings'
import { syncCardOrder } from '@/lib/card'
import { OrderPayActions } from '@/components/store/OrderPayActions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Thank you', robots: { index: false } }

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const load = () => db.query.orders.findFirst({ where: eq(schema.orders.id, id), with: { items: true } })
  let [o, settings] = await Promise.all([load(), getSettings()])
  if (!o) notFound()
  // Back from the card page: confirm with Paystack straight away rather than waiting for the webhook.
  if (o.paymentMethod === 'CARD' && o.status === 'PENDING_PAYMENT') {
    await syncCardOrder(o)
    o = (await load())!
  }
  const card = o.paymentMethod === 'CARD'
  const d = settings.delivery.find((x) => x.id === o.deliveryMethod)
  const paid = o.status !== 'PENDING_PAYMENT' && o.status !== 'FAILED'
  return (
    <div className="container-lux max-w-3xl pb-24 pt-12 md:pt-20">
      <Reveal className="flex flex-col items-start gap-5">
        <span className="eyebrow text-accent-text">Order #{o.number}</span>
        <h1 className="font-display text-[clamp(48px,9vw,84px)] leading-[0.95]">
          {paid ? (
            <>
              Thank you, <em>{o.customerName.split(' ')[0]}.</em>
            </>
          ) : o.status === 'FAILED' ? (
            'Payment didn’t go through'
          ) : (
            'Awaiting payment'
          )}
        </h1>
        <p className="max-w-lg leading-relaxed text-muted">
          {paid
            ? `Payment received${card ? ` (${o.mpesaResultDesc ?? 'card'})` : o.mpesaReceipt ? ` (M-Pesa ${o.mpesaReceipt})` : ''}. We’ll message ${prettyPhone(o.phone)} when it’s on the way.`
            : o.status === 'FAILED'
              ? `${o.mpesaResultDesc ?? 'The payment wasn’t completed.'} Your order is saved, so you can try again.`
              : card
                ? 'Confirming your card payment. This page updates by itself.'
                : 'We haven’t received the M-Pesa confirmation yet. This page updates by itself.'}
        </p>
        <OrderPayActions id={o.id} status={o.status} method={o.paymentMethod} />
      </Reveal>
      <Reveal delay={0.15} className="mt-12 flex flex-col gap-6 border-t border-line pt-8">
        <ul className="flex flex-col gap-3">
          {o.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4">
              <span>
                <span className="font-display text-xl">{i.name}</span>
                <span className="ml-2 text-sm text-muted">
                  {i.colour} · {i.size} × {i.qty}
                </span>
              </span>
              <span className="tabular-nums">{ksh(i.price * i.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="grid gap-2 border-t border-line pt-5 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">{d?.title ?? o.deliveryMethod}</dt>
            <dd>{o.deliveryFee ? ksh(o.deliveryFee) : 'Free'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Deliver to</dt>
            <dd className="text-right">{o.address}</dd>
          </div>
          {o.giftWrap && (
            <div className="flex justify-between">
              <dt className="text-muted">Gift wrap</dt>
              <dd>Yes{o.giftNote ? ' — with your note' : ''}</dd>
            </div>
          )}
          <div className="mt-2 flex justify-between font-display text-2xl">
            <dt>Total</dt>
            <dd>{ksh(o.total)}</dd>
          </div>
        </dl>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/shop" className="btn btn-solid">
            Keep browsing
          </Link>
          <a href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP}?text=${encodeURIComponent(`Hi Steph, a question about order #${o.number}`)}`} className="btn btn-line" target="_blank" rel="noopener noreferrer">
            Questions? WhatsApp us
          </a>
        </div>
      </Reveal>
    </div>
  )
}
