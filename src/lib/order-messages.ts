// Plain module: used by the WhatsApp sender (server) and by pages for tap-to-send links.
import { ksh, prettyPhone } from './format'

export type BriefOrder = {
  id: string
  number: number
  customerName: string
  phone: string
  deliveryMethod: string
  address: string
  deliveryFee: number
  total: number
  giftWrap: boolean
  giftNote: string | null
  paymentMethod: 'MPESA' | 'CARD' | 'CASH'
  channel?: 'ONLINE' | 'IN_STORE'
  mpesaReceipt: string | null
  items: { name: string; colour: string; size: string; price: number; qty: number }[]
}

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')

const first = (n: string) => n.trim().split(/\s+/)[0]
const isPickup = (o: BriefOrder) => o.deliveryMethod === 'pickup'

export const itemLine = (i: BriefOrder['items'][number]) => `${i.name} (${i.colour} · ${i.size}) × ${i.qty} — ${ksh(i.price * i.qty)}`

export function methodLine(o: BriefOrder, deliveryTitle?: string) {
  if (o.channel === 'IN_STORE') return 'Bought in store'
  const title = deliveryTitle ?? o.deliveryMethod
  return isPickup(o) ? `${title} (pick-up)` : `${title} → ${o.address}`
}

export function paymentLine(o: BriefOrder) {
  if (o.paymentMethod === 'CASH') return 'Cash'
  if (o.paymentMethod === 'CARD') return o.mpesaReceipt ? `Card ${o.mpesaReceipt}` : 'Card'
  return o.mpesaReceipt ? `M-Pesa ${o.mpesaReceipt}` : 'M-Pesa'
}

export const HEARTFELT =
  'Every order is packed by hand with so much love. Thank you for trusting us with your glam and for supporting a small business. We can’t wait to see it on your lips!'

/** The thank-you brief for the client. */
export function clientBrief(o: BriefOrder, deliveryTitle?: string) {
  return [
    `💄✨ *Thank you, ${first(o.customerName)}!* ✨💄`,
    '',
    `Your Imports by Steph order *#${o.number}* is confirmed and paid. 🎀`,
    '',
    '🛍️ *Your goodies*',
    ...o.items.map((i) => `• ${itemLine(i)}`),
    '',
    `🚚 ${methodLine(o, deliveryTitle)}`,
    `💰 Total: *${ksh(o.total)}*`,
    '',
    `${HEARTFELT} 💜`,
    '',
    '— Steph & the Imports by Steph family 🌸',
  ].join('\n')
}

/** The "a sale has been made" alert for Steph. */
export function stephBrief(o: BriefOrder, deliveryTitle?: string) {
  return [
    '🎉💸 *Ka-ching! A new sale* 💸🎉',
    '',
    `🧾 Order *#${o.number}* · *${ksh(o.total)}* · ${paymentLine(o)}`,
    `👤 ${o.customerName} · ${prettyPhone(o.phone)}`,
    `🚚 ${methodLine(o, deliveryTitle)}${o.deliveryFee ? ` (${ksh(o.deliveryFee)})` : ' (free)'}`,
    '',
    '🛍️ *Order brief*',
    ...o.items.map((i) => `• ${itemLine(i)}`),
    ...(o.giftWrap ? ['', `🎁 Gift wrap${o.giftNote ? `: “${o.giftNote}”` : ''}`] : []),
    '',
    `👉 ${siteUrl()}/admin/orders/${o.id}`,
  ].join('\n')
}

/** WhatsApp template parameters can't hold new lines or long runs of spaces. */
export const flat = (s: string) => s.replace(/\s*\n+\s*/g, ' · ').replace(/\s{2,}/g, ' ').slice(0, 1000)
