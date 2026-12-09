import Link from 'next/link'
import { desc, eq, ilike, or, and, type SQL } from 'drizzle-orm'
import clsx from 'clsx'
import { db, schema } from '@/db'
import { PageHead } from '@/components/admin/AdminShell'
import { StatusPill } from '@/components/admin/ui'
import { ksh, prettyPhone } from '@/lib/format'
import type { OrderStatus } from '@/db/schema'

const TABS: { k: string; label: string }[] = [
  { k: '', label: 'All' },
  { k: 'PAID', label: 'To pack' },
  { k: 'PROCESSING', label: 'Packing' },
  { k: 'DISPATCHED', label: 'On the way' },
  { k: 'DELIVERED', label: 'Delivered' },
  { k: 'PENDING_PAYMENT', label: 'Awaiting payment' },
  { k: 'FAILED', label: 'Failed' },
]

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const { status, q } = await searchParams
  const where: SQL[] = []
  if (status) where.push(eq(schema.orders.status, status as OrderStatus))
  if (q) where.push(or(ilike(schema.orders.customerName, `%${q}%`), ilike(schema.orders.phone, `%${q.replace(/^0/, '')}%`))!)
  const orders = await db.query.orders.findMany({
    where: where.length ? and(...where) : undefined,
    orderBy: [desc(schema.orders.createdAt)],
    limit: 100,
    with: { items: true },
  })
  return (
    <>
      <PageHead
        title="Orders"
        sub="Pack, dispatch and mark delivered. Customers get a WhatsApp link from each order."
        action={<Link href="/admin/orders/new" className="btn btn-solid">+ In-store sale</Link>}
      />
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <nav className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0" aria-label="Filter orders">
          {TABS.map((t) => (
            <Link
              key={t.k}
              href={t.k ? `/admin/orders?status=${t.k}` : '/admin/orders'}
              className={clsx('flex h-10 shrink-0 items-center border px-4 text-[13px] transition-colors', (status ?? '') === t.k ? 'border-ink bg-ink text-bg' : 'border-line bg-card hover:border-ink')}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <form className="w-full md:w-64">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={q} placeholder="Search name or phone" className="field h-10 text-sm" />
        </form>
      </div>
      <div className="border border-line bg-card">
        {orders.length === 0 ? (
          <p className="p-10 text-center text-sm text-muted">No orders here.</p>
        ) : (
          <ul className="divide-y divide-line">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-4 hover:bg-soft md:grid-cols-[70px_1.4fr_1fr_120px_130px] md:px-5">
                  <span className="text-sm text-muted">#{o.number}</span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm">{o.customerName}</span>
                    <span className="truncate text-xs text-muted">
                      {o.channel === 'IN_STORE' && <span className="mr-1.5 bg-soft px-1.5 py-0.5 text-[10px] uppercase tracking-[0.12em] text-ink">In store</span>}
                      {o.phone ? prettyPhone(o.phone) : null}
                    </span>
                  </span>
                  <span className="hidden truncate text-xs text-muted md:block">
                    {o.items.map((i) => `${i.name} (${i.colour})`).join(', ')}
                  </span>
                  <span className="hidden text-sm tabular-nums md:block">{ksh(o.total)}</span>
                  <span className="justify-self-end">
                    <StatusPill status={o.status} />
                  </span>
                  <span className="col-span-3 text-xs text-muted md:hidden">
                    {ksh(o.total)} · {o.createdAt.toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Nairobi' })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
