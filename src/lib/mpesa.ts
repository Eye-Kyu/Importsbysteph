import 'server-only'

/**
 * Safaricom Daraja — Lipa Na M-Pesa Online (STK push).
 * Docs: https://developer.safaricom.co.ke/APIs/MpesaExpressSimulate
 */

const BASE =
  process.env.MPESA_ENV === 'production' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke'

export const mpesaMock = () => process.env.MPESA_MOCK === 'true'

let cached: { token: string; exp: number } | null = null

async function token() {
  if (cached && cached.exp > Date.now()) return cached.token
  const key = process.env.MPESA_CONSUMER_KEY
  const sec = process.env.MPESA_CONSUMER_SECRET
  if (!key || !sec) throw new Error('M-Pesa keys are not configured')
  const res = await fetch(`${BASE}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: 'Basic ' + Buffer.from(`${key}:${sec}`).toString('base64') },
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`M-Pesa auth failed (${res.status})`)
  const j = (await res.json()) as { access_token: string; expires_in: string }
  cached = { token: j.access_token, exp: Date.now() + (Number(j.expires_in) - 60) * 1000 }
  return cached.token
}

/** YYYYMMDDHHmmss in Nairobi time, as Daraja expects. */
function timestamp() {
  const d = new Date(Date.now() + 3 * 3600e3) // EAT = UTC+3, no DST
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`
}

function password(ts: string) {
  const sc = process.env.MPESA_SHORTCODE!
  return Buffer.from(`${sc}${process.env.MPESA_PASSKEY}${ts}`).toString('base64')
}

export type StkResult = { checkoutRequestId: string; merchantRequestId: string; customerMessage: string }

export async function stkPush(opts: { phone: string; amount: number; reference: string; description: string }) {
  if (mpesaMock()) {
    const id = 'MOCK_' + crypto.randomUUID()
    return { checkoutRequestId: id, merchantRequestId: id, customerMessage: 'Mock STK push sent' } as StkResult
  }
  const ts = timestamp()
  const sc = process.env.MPESA_SHORTCODE!
  const cb = new URL(process.env.MPESA_CALLBACK_URL!)
  if (process.env.MPESA_CALLBACK_TOKEN) cb.searchParams.set('token', process.env.MPESA_CALLBACK_TOKEN)

  const res = await fetch(`${BASE}/mpesa/stkpush/v1/processrequest`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify({
      BusinessShortCode: sc,
      Password: password(ts),
      Timestamp: ts,
      TransactionType: process.env.MPESA_TRANSACTION_TYPE || 'CustomerPayBillOnline',
      Amount: Math.ceil(opts.amount),
      PartyA: opts.phone,
      PartyB: process.env.MPESA_PARTY_B || sc,
      PhoneNumber: opts.phone,
      CallBackURL: cb.toString(),
      AccountReference: opts.reference.slice(0, 12),
      TransactionDesc: opts.description.slice(0, 13),
    }),
  })
  const j = (await res.json().catch(() => ({}))) as Record<string, string>
  if (!res.ok || j.ResponseCode !== '0') {
    throw new Error(j.errorMessage || j.ResponseDescription || `STK push failed (${res.status})`)
  }
  return {
    checkoutRequestId: j.CheckoutRequestID,
    merchantRequestId: j.MerchantRequestID,
    customerMessage: j.CustomerMessage,
  } as StkResult
}

export type StkQuery = { state: 'paid' | 'failed' | 'pending'; desc?: string }

/** Fallback when the callback can't reach us (e.g. local dev without a tunnel). */
export async function stkQuery(checkoutRequestId: string): Promise<StkQuery> {
  const ts = timestamp()
  const res = await fetch(`${BASE}/mpesa/stkpushquery/v1/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify({
      BusinessShortCode: process.env.MPESA_SHORTCODE,
      Password: password(ts),
      Timestamp: ts,
      CheckoutRequestID: checkoutRequestId,
    }),
  })
  const j = (await res.json().catch(() => ({}))) as Record<string, string>
  if (j.ResultCode === undefined) return { state: 'pending', desc: j.errorMessage }
  if (String(j.ResultCode) === '0') return { state: 'paid', desc: j.ResultDesc }
  return { state: 'failed', desc: j.ResultDesc }
}
