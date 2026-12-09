import Link from 'next/link'
import { and, asc, count, desc, gte, inArray, isNotNull, lte, sum, eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { PageHead } from '@/components/admin/AdminShell'
import { StatusPill } from '@/components/admin/ui'
import { getActiveCampaign } from '@/lib/queries'
import { getSettings } from '@/lib/settings'
import { ksh, prettyPhone } from '@/lib/format'

const s = schema
const PAIDISH = ['PAID', 'PROCESSING', 'DISPATCHED', 'DELIVERED'] as const

export default async function Overview() {
  const settings = await getSettings()
  // Midnight in Nairobi
  const now = new Date()
  const eat = new Date(now.getTime() + 3 * 3600e3)
  const today = new Date(Date.UTC(eat.getUTCFullYear(), eat.getUTCMonth(), eat.getUTCDate()) - 3 * 3600e3)
  const week = new Date(today.getTime() - 6 * 86400e3)

  const [[todayStats], [weekStats], [awaiting], low, recent, [subs], campaign, heard] = await Promise.all([
    db.select({ total: sum(s.orders.total), n: count() }).from(s.orders).where(and(inArray(s.orders.status, [...PAIDISH]), gte(s.orders.paidAt, today))),
    db.select({ total: sum(s.orders.total), n: count() }).from(s.orders).where(and(inArray(s.orders.status, [...PAIDISH]), gte(s.orders.paidAt, week))),
    db.select({ n: count() }).from(s.orders).where(inArray(s.orders.status, ['PAID', 'PROCESSING'])),
    db.query.variants.findMany({
      where: lte(s.variants.stock, settings.lowStockThreshold),
      orderBy: [asc(s.variants.stock)],
      limit: 8,
      with: { product: { columns: { name: true, id: true, active: true } } },
    }),
    db.query.orders.findMany({ orderBy: [desc(s.orders.createdAt)], limit: 6, with: { items: true } }),
    db.select({ n: count() }).from(s.subscribers),
    getActiveCampaign(),
    db
      .select({ source: s.orders.heardFrom, n: count() })
      .from(s.orders)
      .where(and(inArray(s.orders.status, [...PAIDISH]), isNotNull(s.orders.heardFrom)))
      .groupBy(s.orders.heardFrom)
      .orderBy(desc(count())),
  ])
  const heardTotal = heard.reduce((n, h) => n + h.n, 0)
  const lowActive = low.filter((v) => v.product.active)

  const kpis = [
    { label: 'Sales today', value: ksh(Number(todayStats.total ?? 0)), hint: `${todayStats.n} paid order${todayStats.n === 1 ? '' : 's'}` },
    { label: 'Last 7 days', value: ksh(Number(weekStats.total ?? 0)), hint: `${weekStats.n} orders` },
    { label: 'To dispatch', value: String(awaiting.n), hint: `Same-day cut-off ${settings.sameDayCutoffHour}:00`, href: '/admin/orders?status=PAID' },
    { label: 'The Glam List', value: String(subs.n), hint: 'Subscribers', href: '/admin/subscribers.csv' },
  ]

  return (
    <>
      <PageHead title="Good day." sub={campaign ? `Live now: ${campaign.title} — ends ${campaign.endsAt.toLocaleDateString('en-KE', { day: 'numeric', month: 'short' })}` : 'No campaign is live. Schedule one to update the homepage.'} action={<Link href="/admin/campaigns/new" className="btn btn-solid">+ New campaign</Link>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {kpis.map((k) => {
          const inner = (
            <>
              <span className="text-[11px] uppercase tracking-[0.12em] text-muted">{k.label}</span>
              <span className="font-display text-3xl leading-none md:text-4xl">{k.value}</span>
              <span className="text-xs text-muted">{k.hint}</span>
            </>
          )
          return k.href ? (
            <Link key={k.label} href={k.href} className="flex flex-col gap-2 border border-line bg-card p-4 transition-transform hover:-translate-y-0.5 md:p-5">
              {inner}
            </Link>
          ) : (
            <div key={k.label} className="flex flex-col gap-2 border border-line bg-card p-4 md:p-5">
              {inner}
            </div>
          )
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="border border-line bg-card p-5 md:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl">Recent orders</h2>
            <Link href="/admin/orders" className="link-underline text-xs uppercase tracking-[0.14em]">All orders</Link>
          </div>
          {recent.length === 0 ? (
            <p className="py-8 text-sm text-muted">No orders yet. They’ll appear here the moment someone pays.</p>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="flex items-center gap-3 py-3 hover:bg-soft md:gap-4">
                    <span className="w-14 shrink-0 text-sm text-muted">#{o.number}</span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm">{o.customerName}</span>
                      <span className="truncate text-xs text-muted">
                        {o.items.length} item{o.items.length > 1 ? 's' : ''} · {prettyPhone(o.phone)}
                      </span>
                    </span>
                    <span className="hidden text-sm tabular-nums sm:inline">{ksh(o.total)}</span>
                    <StatusPill status={o.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="border border-line bg-card p-5 md:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl">Running low</h2>
            <span className="text-xs text-muted">≤ {settings.lowStockThreshold} left</span>
          </div>
          {lowActive.length === 0 ? (
            <p className="py-8 text-sm text-muted">Everything is well stocked.</p>
          ) : (
            <ul className="divide-y divide-line">
              {lowActive.map((v) => (
                <li key={v.id}>
                  <Link href={`/admin/products/${v.product.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:bg-soft">
                    <span className="min-w-0 truncate">
                      {v.product.name} <span className="text-muted">· {v.colour} · {v.size}</span>
                    </span>
                    <span className={v.stock === 0 ? 'text-accent-text' : ''}>{v.stock === 0 ? 'Sold out' : `${v.stock} left`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="mt-6 border border-line bg-card p-5 md:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl">Where clients hear about us</h2>
          <span className="text-xs text-muted">{heardTotal} paid sale{heardTotal === 1 ? '' : 's'} answered</span>
        </div>
        {heard.length === 0 ? (
          <p className="py-6 text-sm text-muted">No answers yet. They come from checkout and from walk-in sales you record.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {heard.map((h) => {
              const pct = Math.round((h.n / heardTotal) * 100)
              return (
                <li key={h.source} className="grid grid-cols-[minmax(0,11rem)_1fr_auto] items-center gap-3 text-sm">
                  <span className="truncate">{h.source}</span>
                  <span className="h-2 overflow-hidden bg-soft">
                    <span className="block h-full bg-accent" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="tabular-nums text-muted">{h.n} · {pct}%</span>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </>
  )
}
