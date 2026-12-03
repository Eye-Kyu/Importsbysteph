import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db, schema } from '@/db'
import { normalizePhone } from '@/lib/format'
import { rateLimit } from '@/lib/rate-limit'

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local'
  if (!rateLimit(`sub:${ip}`, 5, 60_000)) return NextResponse.json({ error: 'Too many attempts' }, { status: 429 })
  const body = await req.json().catch(() => ({}))
  const raw = String(body.contact ?? '').trim()
  const email = z.email().safeParse(raw)
  const contact = email.success ? raw.toLowerCase() : normalizePhone(raw)
  if (!contact) return NextResponse.json({ error: 'Enter an email or Kenyan phone number' }, { status: 400 })
  await db.insert(schema.subscribers).values({ contact }).onConflictDoNothing()
  return NextResponse.json({ ok: true })
}
