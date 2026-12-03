import Link from 'next/link'
import { notFound } from 'next/navigation'
import { asc, eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { deleteCampaign } from '@/app/admin/actions'
import { PageHead } from '@/components/admin/AdminShell'
import { CampaignForm } from '@/components/admin/CampaignForm'
import { StatusPill } from '@/components/admin/ui'
import { campaignStatus } from '@/lib/campaign'

export default async function EditCampaign({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [c, all, looks] = await Promise.all([
    db.query.campaigns.findFirst({ where: eq(schema.campaigns.id, id), with: { products: { orderBy: [asc(schema.campaignProducts.sortOrder)] } } }),
    db.select({ id: schema.products.id, name: schema.products.name, category: schema.products.category }).from(schema.products).where(eq(schema.products.active, true)).orderBy(asc(schema.products.name)),
    db.select({ id: schema.looks.id, title: schema.looks.title }).from(schema.looks),
  ])
  if (!c) notFound()
  return (
    <>
      <Link href="/admin/campaigns" className="link-underline mb-4 inline-block text-xs uppercase tracking-[0.14em] text-muted">← Campaigns</Link>
      <PageHead
        title={c.title}
        action={
          <div className="flex items-center gap-3">
            <StatusPill status={campaignStatus(c)} />
            <form action={deleteCampaign}>
              <input type="hidden" name="id" value={c.id} />
              <button className="btn min-h-11 text-muted hover:text-accent-text">Delete</button>
            </form>
          </div>
        }
      />
      <CampaignForm c={c} all={all} looks={looks} productIds={c.products.map((p) => p.productId)} />
    </>
  )
}
