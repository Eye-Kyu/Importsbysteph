/**
 * TEMPORARY demo data that sits on top of the catalogue from `npm run db:seed`, so
 * every screen has something to show: orders in every status, sales on the
 * dashboard, Glam List subscribers, hidden and visible reviews, a scheduled and an
 * ended campaign, and a second lip look.
 *
 *   npm run db:seed:demo          add the demo data (re-running replaces it)
 *   npm run db:seed:demo -- --remove   take it all out again
 *
 * Every row it inserts is recorded under the `demoSeed` settings key, so removal
 * deletes exactly those rows and nothing the owner created. It never changes stock.
 * Customers use the made-up 2547000xxxxx numbers and @demo.test emails.
 */
import { eq, inArray } from 'drizzle-orm'
import { db, schema } from './index'

const s = schema
const KEY = 'demoSeed'
type Ledger = { orders: string[]; subscribers: string[]; reviews: string[]; campaigns: string[]; looks: string[] }

// Small deterministic random so every run produces the same demo.
let seed = 20261203
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32)
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)]

async function remove() {
  const [row] = await db.select().from(s.settings).where(eq(s.settings.key, KEY))
  if (!row) return console.log('No demo data found.')
  const l = row.value as Ledger
  if (l.orders.length) await db.delete(s.orders).where(inArray(s.orders.id, l.orders)) // items cascade
  if (l.subscribers.length) await db.delete(s.subscribers).where(inArray(s.subscribers.id, l.subscribers))
  if (l.reviews.length) await db.delete(s.reviews).where(inArray(s.reviews.id, l.reviews))
  if (l.campaigns.length) await db.delete(s.campaigns).where(inArray(s.campaigns.id, l.campaigns))
  if (l.looks.length) await db.delete(s.looks).where(inArray(s.looks.id, l.looks))
  await db.delete(s.settings).where(eq(s.settings.key, KEY))
  console.log(`Removed demo data: ${l.orders.length} orders, ${l.subscribers.length} subscribers, ${l.reviews.length} reviews, ${l.campaigns.length} campaigns, ${l.looks.length} looks.`)
}

const CUSTOMERS = [
  ['Wanjiru Kamau', 'Kilimani, Argwings Kodhek Rd, Apt 4B'],
  ['Achieng Otieno', 'South B, Mukoma Rd, House 12'],
  ['Faith Mutua', 'Westlands, Woodvale Grove, Office 3rd floor'],
  ['Mercy Njeri', ''],
  ['Brenda Wairimu', 'Kileleshwa, Mandera Rd, Block C'],
  ['Joy Akinyi', 'Ruiru — Super Metro stage, Kamakis'],
  ['Cynthia Chebet', 'Eldoret — G4S courier office, Uganda Rd'],
  ['Lucy Wambui', 'Upperhill, Hospital Rd, Matumbato Apts'],
  ['Sharon Atieno', 'Lang’ata, Karen Rd, Gate 2'],
  ['Ivy Moraa', 'CBD, Kimathi St, Pick Up Mtaani — Hilton agent'],
  ['Esther Nyambura', 'Parklands, 3rd Avenue, Aga Khan Walk'],
  ['Diana Kerubo', 'Kangemi, Waiyaki Way, Mountain View'],
] as const

// Which zone fits each address above
const ZONE = ['zone-c', 'zone-e', 'zone-c', 'pickup', 'zone-c', 'super-metro', 'countrywide', 'zone-b', 'zone-e', 'mtaani', 'zone-c', 'zone-d']

async function add() {
  await remove()
  const ledger: Ledger = { orders: [], subscribers: [], reviews: [], campaigns: [], looks: [] }

  const products = await db.query.products.findMany({ where: eq(s.products.active, true), with: { variants: true } })
  if (!products.length) throw new Error('No products yet — run `npm run db:seed` first.')
  const bySlug = Object.fromEntries(products.map((p) => [p.slug, p]))
  const [deliveryRow] = await db.select().from(s.settings).where(eq(s.settings.key, 'delivery'))
  const zones = (deliveryRow?.value ?? []) as { id: string; fee: number }[]
  const fee = (id: string) => zones.find((z) => z.id === id)?.fee ?? 0

  /* ── Orders ───────────────────────────────────────────── */
  // [days ago, hour (EAT), status, note]. Spread so "Sales today", "Last 7 days",
  // "To dispatch" and every status tab in Admin › Orders have something in them.
  const plan: [number, number, (typeof s.orderStatusEnum.enumValues)[number], string?][] = [
    [0, 9, 'PAID'], [0, 11, 'PAID'], [0, 12, 'PROCESSING'], [0, 13, 'PENDING_PAYMENT'], [0, 10, 'FAILED', 'Request cancelled by user'],
    [1, 15, 'PROCESSING'], [1, 10, 'DISPATCHED'], [1, 18, 'PAID'],
    [2, 9, 'DISPATCHED'], [2, 14, 'DELIVERED'], [3, 16, 'DELIVERED'], [3, 11, 'FAILED', 'The balance is insufficient for the transaction'],
    [4, 13, 'DELIVERED'], [5, 10, 'DELIVERED'], [5, 19, 'CANCELLED', 'Customer asked to cancel on WhatsApp'],
    [6, 12, 'DELIVERED'], [8, 9, 'DELIVERED'], [10, 17, 'DELIVERED'], [13, 11, 'DELIVERED'],
    [16, 15, 'DELIVERED'], [20, 12, 'DELIVERED'], [24, 10, 'DELIVERED'], [29, 14, 'DELIVERED'],
  ]
  const paidish = new Set(['PAID', 'PROCESSING', 'DISPATCHED', 'DELIVERED'])
  const now = Date.now()
  const midnightEAT = (() => {
    const eat = new Date(now + 3 * 3600e3)
    return Date.UTC(eat.getUTCFullYear(), eat.getUTCMonth(), eat.getUTCDate()) - 3 * 3600e3
  })()

  for (const [i, [daysAgo, hour, status, note]] of plan.entries()) {
    let created = midnightEAT - daysAgo * 86400e3 + (hour - 0) * 3600e3 + Math.floor(rnd() * 50) * 60e3
    if (created > now - 10 * 60e3) created = now - (10 + i) * 60e3 // today's orders must already be in the past
    const ci = i % CUSTOMERS.length
    const [name, addr] = CUSTOMERS[ci]
    const zone = ZONE[ci]

    // 1–3 lines, mostly in-stock shades, sometimes a bundle
    const lines = new Map<string, { p: (typeof products)[number]; v: (typeof products)[number]['variants'][number]; qty: number }>()
    const n = 1 + Math.floor(rnd() * 3)
    while (lines.size < n) {
      const p = pick(products)
      const v = pick(p.variants)
      if (!lines.has(v.id)) lines.set(v.id, { p, v, qty: rnd() < 0.2 ? 2 : 1 })
    }
    const items = [...lines.values()].map(({ p, v, qty }) => ({ productId: p.id, variantId: v.id, name: p.name, colour: v.colour, size: v.size, price: v.price ?? p.price, qty }))
    const subtotal = items.reduce((a, it) => a + it.price * it.qty, 0)
    const giftWrap = i % 7 === 2
    const deliveryFee = fee(zone)
    const isPaid = paidish.has(status)

    const [o] = await db
      .insert(s.orders)
      .values({
        customerName: name,
        phone: `2547000${String(10000 + ci * 137).slice(-5)}`,
        email: i % 3 === 0 ? `${name.split(' ')[0].toLowerCase()}@demo.test` : null,
        deliveryMethod: zone,
        address: zone === 'pickup' ? 'Pick up from Imports by Steph' : addr,
        deliveryFee,
        subtotal,
        total: subtotal + deliveryFee,
        giftWrap,
        giftNote: giftWrap ? 'Happy birthday babe! Wear the red one tonight 💋' : null,
        status,
        mpesaCheckoutRequestId: `ws_CO_DEMO_${Date.now()}_${i}`,
        mpesaMerchantRequestId: `DEMO-${1000 + i}`,
        mpesaReceipt: isPaid ? `TL${String.fromCharCode(65 + (i % 26))}${(7000000 + i * 7919).toString(36).toUpperCase()}` : null,
        mpesaResultDesc: note ?? (isPaid ? 'The service request is processed successfully.' : null),
        stkSentAt: new Date(created + 5e3),
        paidAt: isPaid ? new Date(created + 40e3) : null,
        createdAt: new Date(created),
        updatedAt: new Date(created + (isPaid ? 3600e3 : 60e3)),
      })
      .returning({ id: s.orders.id })
    await db.insert(s.orderItems).values(items.map((it) => ({ ...it, orderId: o.id })))
    ledger.orders.push(o.id)
  }

  /* ── Glam List subscribers ────────────────────────────── */
  const contacts = [
    '254700010001', '254700010002', '254700010003', '254700010004', '254700010005', '254700010006',
    'glam1@demo.test', 'glam2@demo.test', 'glam3@demo.test', 'lipjunkie@demo.test', 'nude.queen@demo.test', 'glossgirl@demo.test',
  ]
  for (const [i, contact] of contacts.entries()) {
    const [r] = await db
      .insert(s.subscribers)
      .values({ contact, createdAt: new Date(now - (i * 2.3 + 0.2) * 86400e3) })
      .onConflictDoNothing({ target: s.subscribers.contact })
      .returning({ id: s.subscribers.id })
    if (r) ledger.subscribers.push(r.id)
  }

  /* ── Reviews (two hidden, to show moderation) ─────────── */
  const reviews: [string, string, string, number, string, boolean][] = [
    ['velvet-kiss-matte-lipstick', 'Brenda', 'Medium', 2, 'Nairobi Nude is my everyday now. Didn’t dry my lips even after a full day at work.', true],
    ['velvet-kiss-matte-lipstick', 'Joy', 'Deep', 3, 'Berry Night came out a little deeper than the picture, but honestly even better.', true],
    ['satin-crush-lipstick', 'Lucy', 'Light', 2, 'Pink Champagne is so soft and pretty. The vanilla smell is a bonus.', true],
    ['glass-glaze-gloss', 'Ivy', 'Deep', 2, 'Toffee Glaze over Chocolate liner = perfection. Delivery was same day to CBD.', true],
    ['cherry-drip-lip-oil', 'Sharon', 'Medium', 1, 'Cherry Red is sheerer than it looks in the photo, more of a tint. Still love it.', true],
    ['the-glam-trio', 'Esther', 'Medium', 2, 'Bought The Red Edit as a gift for my sister and the lilac box was so cute.', true],
    ['overnight-lip-mask', 'Diana', 'Deep', 2, 'My lips have never been this soft. I use it every single night.', true],
    ['define-me-lip-liner', 'Cynthia', 'Light', 2, 'Courier to Eldoret took two days, packaging was perfect.', false],
    ['glass-glaze-gloss', 'Anonymous', 'Medium', 1, 'Is this the original one? Mine smells different from my friend’s.', false],
  ]
  for (const [i, [slug, name, skinTone, shadeMatch, body, approved]] of reviews.entries()) {
    const p = bySlug[slug]
    if (!p) continue
    const [r] = await db
      .insert(s.reviews)
      .values({ productId: p.id, name, skinTone, shadeMatch, body, approved, createdAt: new Date(now - (i + 1) * 1.7 * 86400e3) })
      .returning({ id: s.reviews.id })
    ledger.reviews.push(r.id)
  }

  /* ── A second look, plus a scheduled and an ended campaign ─ */
  const [look] = await db
    .insert(s.looks)
    .values({ slug: 'demo-red-carpet-lip', title: 'The red carpet lip.', image: '/demo/looks/red-carpet-lip.jpg', subtitle: 'Classic Red liner, Cherry Pop matte and a dab of Lilac Dream shimmer in the centre.', active: true })
    .returning()
  ledger.looks.push(look.id)
  const spots: [string, number, number][] = [['define-me-lip-liner', 30, 55], ['velvet-kiss-matte-lipstick', 50, 62], ['lilac-shimmer-gloss', 68, 54]]
  await db.insert(s.hotspots).values(spots.filter(([sl]) => bySlug[sl]).map(([sl, x, y], i) => ({ lookId: look.id, productId: bySlug[sl].id, x, y, sortOrder: i })))

  const campaigns = [
    {
      values: {
        title: 'Valentine’s Red Edit (scheduled)', eyebrow: 'Coming soon · Valentine’s', headline: 'Red, but make it yours.',
        subheadline: 'Six reds for every undertone and a Glam Trio gift box. Goes live automatically on its start date.',
        ctaLabel: 'Shop the reds', heroImage: '/demo/campaigns/red-edit.jpg', startsAt: new Date(now + 12 * 86400e3), endsAt: new Date(now + 26 * 86400e3),
        published: true, earlyAccessHours: 24, channels: ['WhatsApp', 'Instagram'], lookId: look.id,
      },
      slugs: ['the-glam-trio', 'velvet-kiss-matte-lipstick', 'define-me-lip-liner'],
    },
    {
      values: {
        title: 'Back to School Gloss (ended)', eyebrow: 'Ended', headline: 'Gloss for every lecture.',
        subheadline: 'Our mini Gloss Party Set at a student price. This one is over, so the homepage ignores it.',
        ctaLabel: 'Shop gloss', heroImage: '/demo/campaigns/back-to-school.jpg', startsAt: new Date(now - 40 * 86400e3), endsAt: new Date(now - 26 * 86400e3),
        published: true, showCountdown: false, channels: ['TikTok'],
      },
      slugs: ['gloss-party-set', 'glass-glaze-gloss'],
    },
    {
      values: {
        title: 'Lip Care Week (draft)', eyebrow: 'Draft', headline: 'Soft lips, all week.',
        subheadline: 'Unpublished drafts never show on the store, even inside their dates.',
        ctaLabel: 'Shop lip care', heroImage: '/demo/campaigns/lip-care.jpg', startsAt: new Date(now - 86400e3), endsAt: new Date(now + 6 * 86400e3), published: false,
      },
      slugs: ['sugar-glow-lip-scrub', 'overnight-lip-mask', 'tinted-lip-balm'],
    },
  ]
  for (const c of campaigns) {
    const [row] = await db.insert(s.campaigns).values(c.values).returning({ id: s.campaigns.id })
    ledger.campaigns.push(row.id)
    const ids = c.slugs.filter((sl) => bySlug[sl]).map((sl, i) => ({ campaignId: row.id, productId: bySlug[sl].id, sortOrder: i }))
    if (ids.length) await db.insert(s.campaignProducts).values(ids)
  }

  await db.insert(s.settings).values({ key: KEY, value: ledger }).onConflictDoUpdate({ target: s.settings.key, set: { value: ledger } })
  console.log(
    `Added demo data: ${ledger.orders.length} orders, ${ledger.subscribers.length} subscribers, ${ledger.reviews.length} reviews (2 hidden), ` +
      `${ledger.campaigns.length} campaigns (scheduled, ended, draft), 1 look.\nRemove it with: npm run db:seed:demo -- --remove`,
  )
}

;(process.argv.includes('--remove') ? remove() : add())
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
