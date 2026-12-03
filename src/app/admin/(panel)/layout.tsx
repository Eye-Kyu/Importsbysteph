import { count, inArray } from 'drizzle-orm'
import { db, schema } from '@/db'
import { requireAdmin } from '@/lib/auth'
import { AdminShell } from '@/components/admin/AdminShell'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Steph Studio', robots: { index: false, follow: false } }

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin()
  const [{ n }] = await db.select({ n: count() }).from(schema.orders).where(inArray(schema.orders.status, ['PAID', 'PROCESSING']))
  return (
    <AdminShell name={me.name} pending={n}>
      {children}
    </AdminShell>
  )
}
