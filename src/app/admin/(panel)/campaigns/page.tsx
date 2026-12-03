import Link from 'next/link'
import { desc } from 'drizzle-orm'
import { db, schema } from '@/db'
import { PageHead } from '@/components/admin/AdminShell'
import { StatusPill } from '@/components/admin/ui'
import { campaignStatus } from '@/lib/campaign'

export default async function Campaigns() {
  const rows = await db.query.campaigns.findMany({ orderBy: [desc(schema.campaigns.startsAt)], with: { products: true } })
  const fmt = (d: Date) => d.toLocaleString('en-KE', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Nairobi' })
  return (
    <>
      <PageHead title="Campaigns & drops" sub="Plan a drop, choose what customers see, and schedule it — the homepage updates itself." action={<Link href="/admin/campaigns/new" className="btn btn-solid">+ New campaign</Link>} />
      <div className="grid gap-3">
        {rows.length === 0 && <p className="border border-line bg-card p-10 text-center text-sm text-muted">No campaigns yet.</p>}
        {rows.map((c) => (
          <Link key={c.id} href={`/admin/campaigns/${c.id}`} className="flex flex-col gap-3 border border-line bg-card p-4 transition-colors hover:border-ink sm:flex-row sm:items-center md:p-5">
            <span className="h-16 w-24 shrink-0 bg-photo bg-cover bg-center" style={c.heroImage ? { backgroundImage: `url(${c.heroImage})` } : undefined} />
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="truncate font-display text-xl">{c.title}</span>
              <span className="text-xs text-muted">{fmt(c.startsAt)} → {fmt(c.endsAt)} · {c.products.length} products{c.channels.length ? ` · ${c.channels.join(', ')}` : ''}</span>
            </span>
            <StatusPill status={campaignStatus(c)} />
          </Link>
        ))}
      </div>
    </>
  )
}
