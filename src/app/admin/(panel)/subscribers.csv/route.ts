import { desc } from 'drizzle-orm'
import { db, schema } from '@/db'
import { getSession } from '@/lib/auth'

export async function GET() {
  if (!(await getSession())) return new Response('Unauthorised', { status: 401 })
  const rows = await db.select().from(schema.subscribers).orderBy(desc(schema.subscribers.createdAt))
  const csv = ['contact,joined', ...rows.map((r) => `"${r.contact.replace(/"/g, '""')}",${r.createdAt.toISOString()}`)].join('\n')
  return new Response(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="maison-circle.csv"' } })
}
