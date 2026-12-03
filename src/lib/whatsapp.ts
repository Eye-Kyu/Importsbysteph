import 'server-only'
import { eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { ksh, prettyPhone } from './format'
import { getSettings } from './settings'
import { WHATSAPP } from './whatsapp-number'
import { flat, itemLine, methodLine, paymentLine, siteUrl, type BriefOrder } from './order-messages'

/**
 * Order messages through the WhatsApp Business Cloud API (Meta).
 * Set WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID to send automatically.
 * Without them nothing is sent, and the order page shows tap-to-send buttons instead.
 * Messages a business starts must use templates Meta has approved; see the README.
 */
const API = 'https://graph.facebook.com/v21.0'

export const whatsappEnabled = () => !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID)

const lang = () => process.env.WHATSAPP_TEMPLATE_LANG || 'en'
const sticker = (name: 'thanks' | 'sale', ext: 'png' | 'webp') => `${siteUrl()}/brand/sticker-${name}.${ext}`

async function send(payload: Record<string, unknown>) {
  const res = await fetch(`${API}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', ...payload }),
  })
  if (!res.ok) throw new Error(`WhatsApp ${res.status}: ${(await res.text()).slice(0, 300)}`)
}

function sendTemplate(to: string, name: string, params: string[], headerImage: string) {
  return send({
    to,
    type: 'template',
    template: {
      name,
      language: { code: lang() },
      components: [
        { type: 'header', parameters: [{ type: 'image', image: { link: headerImage } }] },
        { type: 'body', parameters: params.map((text) => ({ type: 'text', text: flat(text) || '-' })) },
      ],
    },
  })
}

/** Stickers are free-form messages, so they only arrive inside an open 24-hour chat. Best effort. */
const sendSticker = (to: string, link: string) => send({ to, type: 'sticker', sticker: { link } })

async function attempt(label: string, fn: () => Promise<unknown>) {
  try {
    await fn()
  } catch (e) {
    console.error(`WhatsApp ${label} failed:`, (e as Error).message)
  }
}

/** Thank the client and tell Steph about the sale. Never throws. */
export async function notifyOrderPaid(orderId: string) {
  if (!whatsappEnabled()) {
    console.info(`WhatsApp not configured; order ${orderId} messages are left to the tap-to-send buttons.`)
    return
  }
  try {
    const [o, settings] = await Promise.all([
      db.query.orders.findFirst({ where: eq(schema.orders.id, orderId), with: { items: true } }),
      getSettings(),
    ])
    if (!o) return
    const order = o as BriefOrder
    const title = settings.delivery.find((d) => d.id === o.deliveryMethod)?.title
    const items = order.items.map(itemLine).join(' | ')

    await attempt('client thank-you', async () => {
      await sendTemplate(
        o.phone,
        process.env.WHATSAPP_TEMPLATE_CLIENT || 'order_thank_you',
        [o.customerName.split(' ')[0], String(o.number), items, methodLine(order, title), ksh(o.total)],
        sticker('thanks', 'png'),
      )
      await attempt('client sticker', () => sendSticker(o.phone, sticker('thanks', 'webp')))
    })

    await attempt('sale alert', () =>
      sendTemplate(
        WHATSAPP,
        process.env.WHATSAPP_TEMPLATE_OWNER || 'new_sale_alert',
        [
          String(o.number),
          ksh(o.total),
          paymentLine(order),
          `${o.customerName} · ${prettyPhone(o.phone)}`,
          `${methodLine(order, title)} (${o.deliveryFee ? ksh(o.deliveryFee) : 'free'})`,
          items,
          o.giftWrap ? `Gift wrap${o.giftNote ? `: “${o.giftNote}”` : ''}` : 'No gift wrap',
          `${siteUrl()}/admin/orders/${o.id}`,
        ],
        sticker('sale', 'png'),
      ),
    )
  } catch (e) {
    console.error('WhatsApp order messages failed:', e)
  }
}
