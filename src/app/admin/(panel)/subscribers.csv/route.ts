import { desc } from 'drizzle-orm'
import { db, schema } from '@/db'
import { getSession } from '@/lib/auth'

export async function GET() {
  if (!(await getSession())) return new Response('Unauthorised', { status: 401 })
  const rows = await db.select().from(schema.subscribers).orderBy(desc(schema.subscribers.createdAt))
  // Prefix values Excel/Sheets would run as a formula (CSV injection).
  const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`
  const csv = ['contact,joined', ...rows.map((r) => `${cell(r.contact)},${r.createdAt.toISOString()}`)].join('\n')
  return new Response(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="maison-circle.csv"' } })
}
