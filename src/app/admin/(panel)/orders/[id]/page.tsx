import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { MessageCircle } from 'lucide-react'
import { db, schema } from '@/db'
import { setOrderStatus } from '@/app/admin/actions'
import { PageHead } from '@/components/admin/AdminShell'
import { StatusPill, SubmitButton } from '@/components/admin/ui'
import { ksh, prettyPhone } from '@/lib/format'
import { getSettings } from '@/lib/settings'
import { waTo } from '@/lib/whatsapp-number'
import { clientBrief, paymentLine, type BriefOrder } from '@/lib/order-messages'

const FLOW = ['PAID', 'PROCESSING', 'DISPATCHED', 'DELIVERED'] as const
const NEXT: Record<string, { to: string; label: string; msg: (n: string, no: number) => string } | undefined> = {
  PAID: { to: 'PROCESSING', label: 'Start packing', msg: (n, no) => `Hi ${n}, thank you for your Imports by Steph order #${no}! We’re packing your glam now 💜` },
  PROCESSING: { to: 'DISPATCHED', label: 'Mark dispatched', msg: (n, no) => `Hi ${n}, your Imports by Steph order #${no} is on the way to you.` },
  DISPATCHED: { to: 'DELIVERED', label: 'Mark delivered', msg: (n, no) => `Hi ${n}, we hope you love your new lip goodies (order #${no}). Tag us @importsbysteph!` },
}

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [o, settings] = await Promise.all([db.query.orders.findFirst({ where: eq(schema.orders.id, id), with: { items: true } }), getSettings()])
  if (!o) notFound()
  const step = NEXT[o.status]
  const first = o.customerName.split(' ')[0]
  const d = settings.delivery.find((x) => x.id === o.deliveryMethod)
  const at = FLOW.indexOf(o.status as (typeof FLOW)[number])
  const inStore = o.channel === 'IN_STORE'

  return (
    <>
      <Link href="/admin/orders" className="link-underline mb-4 inline-block text-xs uppercase tracking-[0.14em] text-muted">
        ← Orders
      </Link>
      <PageHead
        title={`Order #${o.number}`}
        sub={o.createdAt.toLocaleString('en-KE', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Nairobi' })}
        action={<StatusPill status={o.status} />}
      />

      {at >= 0 && !inStore && (
        <ol className="mb-6 grid grid-cols-4 gap-1" aria-label="Progress">
          {FLOW.map((f, i) => (
            <li key={f} className="flex flex-col gap-2">
              <span className={i <= at ? 'h-1 bg-accent' : 'h-1 bg-line'} />
              <span className={i <= at ? 'text-[11px] uppercase tracking-[0.12em]' : 'text-[11px] uppercase tracking-[0.12em] text-muted'}>{f.toLowerCase()}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="border border-line bg-card p-5 md:p-6">
          <h2 className="mb-4 font-display text-2xl">Items</h2>
          <ul className="divide-y divide-line">
            {o.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4 py-3 text-sm">
                <span>
                  {i.name} <span className="text-muted">· {i.colour} · {i.size} × {i.qty}</span>
                </span>
                <span className="tabular-nums">{ksh(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 grid gap-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{ksh(o.subtotal)}</dd></div>
            {!inStore && <div className="flex justify-between"><dt className="text-muted">{d?.title ?? o.deliveryMethod}</dt><dd>{o.deliveryFee ? ksh(o.deliveryFee) : 'Free'}</dd></div>}
            <div className="flex justify-between font-display text-2xl"><dt>Total</dt><dd>{ksh(o.total)}</dd></div>
          </dl>
          {o.giftWrap && (
            <div className="mt-5 bg-soft p-4 text-sm">
              <span className="eyebrow mb-2 block text-accent-text">Gift wrap</span>
              {o.giftNote ? <p className="font-display text-xl italic">“{o.giftNote}”</p> : <p className="text-muted">No note.</p>}
            </div>
          )}
        </section>

        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3 border border-line bg-card p-5 text-sm md:p-6">
            <h2 className="font-display text-2xl">Customer</h2>
            <p>{o.customerName}</p>
            {(o.phone || o.email) && (
              <p>
                {o.phone && <a href={`tel:+${o.phone}`} className="link-underline">{prettyPhone(o.phone)}</a>}
                {o.phone && o.email && ' · '}
                {o.email}
              </p>
            )}
            <p className="text-muted">{inStore ? 'Sold in store' : o.address}</p>
            {o.heardFrom && <p className="text-xs text-muted">Heard about us: <span className="text-ink">{o.heardFrom}</span></p>}
            <p className="text-xs text-muted">
              {inStore
                ? `Paid: ${paymentLine(o as BriefOrder)}`
                : <>{o.paymentMethod === 'CARD' ? 'Card' : 'M-Pesa'}: {o.mpesaReceipt ?? o.paymentReference ?? '—'} {o.mpesaResultDesc && `· ${o.mpesaResultDesc}`}</>}
            </p>
            {o.phone && <a
              href={`https://wa.me/${o.phone}?text=${encodeURIComponent(step ? step.msg(first, o.number) : `Hi ${first}, this is Imports by Steph about order #${o.number}.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-line mt-2"
            >
              <MessageCircle size={16} /> Message on WhatsApp
            </a>}
            {o.phone && !['PENDING_PAYMENT', 'FAILED', 'CANCELLED'].includes(o.status) && (
              <a href={waTo(o.phone, clientBrief(o as BriefOrder, d?.title))} target="_blank" rel="noopener noreferrer" className="btn btn-accent">
                <MessageCircle size={16} /> Send thank-you brief
              </a>
            )}
          </section>
          {step && (
            <form action={setOrderStatus} className="flex flex-col gap-3 border border-line bg-card p-5 md:p-6">
              <input type="hidden" name="id" value={o.id} />
              <input type="hidden" name="status" value={step.to} />
              <SubmitButton variant="accent">{step.label}</SubmitButton>
              <p className="text-xs text-muted">Then send the customer the WhatsApp update above.</p>
            </form>
          )}
          {['PAID', 'PROCESSING'].includes(o.status) && (
            <form action={setOrderStatus}>
              <input type="hidden" name="id" value={o.id} />
              <input type="hidden" name="status" value="CANCELLED" />
              <button className="link-underline text-xs uppercase tracking-[0.14em] text-muted">Cancel order (refund via M-Pesa manually)</button>
            </form>
          )}
        </div>
      </div>
    </>
  )
}
