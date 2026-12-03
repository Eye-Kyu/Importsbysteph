import Link from 'next/link'
import { desc } from 'drizzle-orm'
import { db, schema } from '@/db'
import { PageHead } from '@/components/admin/AdminShell'

export default async function Looks() {
  const rows = await db.query.looks.findMany({ orderBy: [desc(schema.looks.createdAt)], with: { hotspots: true } })
  return (
    <>
      <PageHead title="Lookbooks" sub="Lip looks customers can shop product by product — or all at once." action={<Link href="/admin/looks/new" className="btn btn-solid">+ New look</Link>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {rows.map((l) => (
          <Link key={l.id} href={`/admin/looks/${l.id}`} className="group flex flex-col gap-2 border border-line bg-card p-3 transition-colors hover:border-ink">
            <span className="aspect-[4/5] bg-photo bg-cover bg-center transition-opacity group-hover:opacity-90" style={l.image ? { backgroundImage: `url(${l.image})` } : undefined} />
            <span className="font-display text-lg leading-tight">{l.title}</span>
            <span className="text-xs text-muted">{l.hotspots.length} products · {l.active ? 'Active' : 'Hidden'}</span>
          </Link>
        ))}
      </div>
    </>
  )
}
