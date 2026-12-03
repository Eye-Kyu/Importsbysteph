import Link from 'next/link'
import { asc } from 'drizzle-orm'
import { Play } from 'lucide-react'
import { db, schema } from '@/db'
import { PageHead } from '@/components/admin/AdminShell'

export default async function StoriesAdmin() {
  const rows = await db.query.stories.findMany({ orderBy: [asc(schema.stories.group), asc(schema.stories.sortOrder), asc(schema.stories.createdAt)] })
  const now = Date.now()
  const groups = [...new Set(rows.map((r) => r.group))]
  return (
    <>
      <PageHead
        title="Stories"
        sub="Short photos and videos in circles under the marquee: a new batch, bestsellers, featured picks or a promo."
        action={<Link href="/admin/stories/new" className="btn btn-solid">+ New story</Link>}
      />
      {rows.length === 0 && <p className="text-sm text-muted">No stories yet. Post your first one.</p>}
      <div className="flex flex-col gap-10">
        {groups.map((g) => (
          <section key={g} className="flex flex-col gap-3">
            <h2 className="font-display text-2xl">{g}</h2>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
              {rows.filter((r) => r.group === g).map((r) => {
                const expired = r.expiresAt && r.expiresAt.getTime() < now
                const live = r.active && !expired
                return (
                  <Link key={r.id} href={`/admin/stories/${r.id}`} className="group flex flex-col gap-2 border border-line bg-card p-2 transition-colors hover:border-ink">
                    <span className="relative aspect-[9/16] overflow-hidden bg-photo bg-cover bg-center" style={r.mediaType === 'image' ? { backgroundImage: `url(${r.media})` } : undefined}>
                      {r.mediaType === 'video' && (
                        <>
                          <video src={`${r.media}#t=0.1`} muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" />
                          <Play size={18} className="absolute left-2 top-2 text-white drop-shadow" />
                        </>
                      )}
                    </span>
                    <span className="line-clamp-1 text-xs">{r.caption ?? 'No caption'}</span>
                    <span className={live ? 'text-[11px] text-accent-text' : 'text-[11px] text-muted'}>{live ? 'Live' : expired ? 'Expired' : 'Hidden'}</span>
                  </Link>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}
