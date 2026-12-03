import { NextResponse } from 'next/server'
import { handleCardWebhook } from '@/lib/card'

/** Paystack → set this URL as the webhook in Paystack › Settings › API Keys & Webhooks. */
export async function POST(req: Request) {
  const raw = await req.text()
  const ok = await handleCardWebhook(raw, req.headers.get('x-paystack-signature'))
  return NextResponse.json({ ok }, { status: ok ? 200 : 401 })
}
