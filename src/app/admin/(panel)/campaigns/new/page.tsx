import Link from 'next/link'
import { asc, eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { PageHead } from '@/components/admin/AdminShell'
import { CampaignForm } from '@/components/admin/CampaignForm'

export default async function NewCampaign() {
  const [all, looks] = await Promise.all([
    db.select({ id: schema.products.id, name: schema.products.name, category: schema.products.category }).from(schema.products).where(eq(schema.products.active, true)).orderBy(asc(schema.products.name)),
    db.select({ id: schema.looks.id, title: schema.looks.title }).from(schema.looks),
  ])
  return (
    <>
      <Link href="/admin/campaigns" className="link-underline mb-4 inline-block text-xs uppercase tracking-[0.14em] text-muted">← Campaigns</Link>
      <PageHead title="New campaign" />
      <CampaignForm all={all} looks={looks} productIds={[]} />
    </>
  )
}
