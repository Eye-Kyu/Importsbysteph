import bcrypt from 'bcryptjs'
import { db, schema } from './index'
import type { LegacyCategory } from './schema'
import { ensureCategories } from './default-categories'
import { DEFAULT_DELIVERY } from '../lib/settings-defaults'

const s = schema

type Shade = { name: string; hex: string; stock?: number }
type SeedProduct = {
  slug: string
  name: string
  category: LegacyCategory
  subtitle?: string
  description: string
  price: number
  compareAt?: number
  badge?: string
  featured?: boolean
  swatchNote?: string
  details?: string[]
  shades: Shade[]
  size?: string
  lip: {
    benefit: string
    finish?: 'matte' | 'satin' | 'gloss' | 'shimmer' | 'sheer'
    coverage?: number
    wearTime?: string
    ingredients?: string
    howToUse?: string
  }
}

// No photos are seeded: the store shows labelled lilac placeholders until the
// owner uploads real product shots in Admin › Products.
const products: SeedProduct[] = [
  {
    slug: 'velvet-kiss-matte-lipstick',
    name: 'Velvet Kiss Matte Lipstick',
    category: 'LIPSTICK',
    subtitle: 'Liquid matte · 4 ml',
    description: 'A weightless liquid matte that sets to a soft velvet blur. Rich colour in one swipe, and it won’t crack or dry your lips by lunch.',
    price: 1200,
    badge: 'Bestseller',
    featured: true,
    swatchNote: 'Swatched on light, medium and deep skin in natural light.',
    details: ['4 ml liquid lipstick with doe-foot applicator', 'Vegan and cruelty-free', 'Transfer-resistant once set'],
    size: '4 ml',
    shades: [
      { name: 'Nairobi Nude', hex: '#B9806A', stock: 14 },
      { name: 'Cocoa Kiss', hex: '#7A4A3A', stock: 9 },
      { name: 'Rosewood', hex: '#A35A62', stock: 2 },
      { name: 'Cherry Pop', hex: '#B3122E', stock: 11 },
      { name: 'Berry Night', hex: '#6B1F3E', stock: 6 },
      { name: 'Espresso', hex: '#4A2A22', stock: 0 },
    ],
    lip: {
      benefit: 'All-day colour · Velvet matte',
      finish: 'matte',
      coverage: 5,
      wearTime: 'Up to 8 hours',
      ingredients: 'Vitamin E, jojoba oil, shea butter',
      howToUse: 'Start with clean, exfoliated lips. Line first if you like, then swipe from the centre outwards. Let it set for 60 seconds before you blot.',
    },
  },
  {
    slug: 'satin-crush-lipstick',
    name: 'Satin Crush Lipstick',
    category: 'LIPSTICK',
    subtitle: 'Bullet lipstick · Creamy satin',
    description: 'Creamy, comfortable colour with a soft satin glow. The lipstick you reach for every morning without thinking twice.',
    price: 1400,
    badge: 'New',
    details: ['3.5 g bullet', 'Lightly scented with vanilla'],
    size: '3.5 g',
    shades: [
      { name: 'Honey Bare', hex: '#C48A6E', stock: 8 },
      { name: 'Pink Champagne', hex: '#D88A9C', stock: 7 },
      { name: 'Mocha Mood', hex: '#8A5040', stock: 5 },
      { name: 'Ruby Rush', hex: '#9E1B32', stock: 3 },
    ],
    lip: {
      benefit: 'Comfortable wear · Soft glow',
      finish: 'satin',
      coverage: 4,
      wearTime: '4–5 hours',
      ingredients: 'Shea butter, castor oil, vitamin E',
      howToUse: 'Apply straight from the bullet. For a softer look, dab on with your finger and blend.',
    },
  },
  {
    slug: 'glass-glaze-gloss',
    name: 'Glass Glaze Lip Gloss',
    category: 'LIP_GLOSS',
    subtitle: 'High-shine gloss · Non-sticky',
    description: 'Mirror shine without the stick. A cushiony gloss that makes lips look fuller, wears alone or over any lipstick or liner.',
    price: 900,
    badge: 'Bestseller',
    featured: true,
    details: ['6 ml tube with plush applicator', 'Non-sticky formula'],
    size: '6 ml',
    shades: [
      { name: 'Crystal Clear', hex: '#F3E6EE', stock: 20 },
      { name: 'Toffee Glaze', hex: '#C08A6C', stock: 12 },
      { name: 'Pink Sugar', hex: '#E59AB4', stock: 9 },
      { name: 'Brown Sugar', hex: '#8E5A44', stock: 2 },
      { name: 'Juicy Berry', hex: '#7E2448', stock: 6 },
    ],
    lip: {
      benefit: 'Glass shine · Non-sticky · Plumping look',
      finish: 'gloss',
      coverage: 2,
      wearTime: '2–3 hours',
      ingredients: 'Hyaluronic acid, jojoba oil, vitamin E',
      howToUse: 'Wear alone for a juicy wash of colour, or layer over liner for the classic 90s lip.',
    },
  },
  {
    slug: 'lilac-shimmer-gloss',
    name: 'Lilac Shimmer Gloss',
    category: 'LIP_GLOSS',
    subtitle: 'Shimmer gloss · Light-catching',
    description: 'Fine pearl shimmer in a sheer, glossy base. It catches the light every time you smile — our signature, in Steph’s favourite colour.',
    price: 1000,
    badge: 'Steph’s pick',
    details: ['6 ml tube', 'Fine pearl, no glitter grit'],
    size: '6 ml',
    shades: [
      { name: 'Lilac Dream', hex: '#D7A2EA', stock: 10 },
      { name: 'Rose Gold', hex: '#D9928A', stock: 7 },
      { name: 'Bronze Babe', hex: '#9C6A48', stock: 5 },
    ],
    lip: {
      benefit: 'Pearl shimmer · Hydrating',
      finish: 'shimmer',
      coverage: 2,
      wearTime: '2–3 hours',
      ingredients: 'Mica pearl, squalane, vitamin E',
      howToUse: 'Dab on the centre of your lips over a liner or lipstick for a 3D, fuller look.',
    },
  },
  {
    slug: 'define-me-lip-liner',
    name: 'Define Me Lip Liner',
    category: 'LIP_LINER',
    subtitle: 'Creamy pencil · Long-wear',
    description: 'A creamy pencil that glides on, then stays put. Line, overline or fill in completely as a base for gloss.',
    price: 600,
    featured: true,
    details: ['Retractable pencil with built-in sharpener', 'Waterproof once set'],
    size: '0.35 g',
    shades: [
      { name: 'Nude Liner', hex: '#A8735E', stock: 18 },
      { name: 'Cinnamon', hex: '#8A4E38', stock: 12 },
      { name: 'Chocolate', hex: '#5A3326', stock: 15 },
      { name: 'Mauve', hex: '#9A5A6E', stock: 4 },
      { name: 'Classic Red', hex: '#A3172C', stock: 8 },
      { name: 'Plum', hex: '#5E1E3A', stock: 1 },
    ],
    lip: {
      benefit: 'Defines · Smudge-proof',
      finish: 'matte',
      coverage: 5,
      wearTime: 'Up to 10 hours',
      ingredients: 'Vitamin E, jojoba esters',
      howToUse: 'Trace your natural lip line (or just outside it to overline), then smudge inwards slightly. Top with gloss.',
    },
  },
  {
    slug: 'cherry-drip-lip-oil',
    name: 'Cherry Drip Lip Oil',
    category: 'LIP_OIL',
    subtitle: 'Tinted lip oil · Nourishing',
    description: 'A tinted oil that melts in, softens and leaves a glossy flush of colour. Like a balm and a gloss had a baby.',
    price: 950,
    badge: 'New',
    details: ['5 ml with oversized applicator', 'Cherry-scented'],
    size: '5 ml',
    shades: [
      { name: 'Clear Cherry', hex: '#F2D6DC', stock: 10 },
      { name: 'Pink Drip', hex: '#E08AA6', stock: 8 },
      { name: 'Cherry Red', hex: '#C1243A', stock: 6 },
      { name: 'Cocoa Drip', hex: '#8A5244', stock: 5 },
    ],
    lip: {
      benefit: 'Nourishing · Glossy tint',
      finish: 'sheer',
      coverage: 1,
      wearTime: '2–3 hours',
      ingredients: 'Cherry seed oil, jojoba oil, vitamin E',
      howToUse: 'Swipe on bare lips, or over matte lipstick to give it a glossy finish.',
    },
  },
  {
    slug: 'sugar-glow-lip-scrub',
    name: 'Sugar Glow Lip Scrub',
    category: 'LIP_CARE',
    subtitle: 'Brown sugar scrub · 15 g',
    description: 'Gently buffs away dry, flaky skin so every lipstick goes on smoother. Smells like vanilla cake.',
    price: 700,
    details: ['15 g jar', 'Use 2–3 times a week'],
    size: '15 g',
    shades: [{ name: 'Vanilla', hex: '#E9D3B8', stock: 16 }],
    lip: { benefit: 'Exfoliates · Softens', ingredients: 'Brown sugar, shea butter, coconut oil', howToUse: 'Massage a little onto damp lips in small circles for 30 seconds, then wipe off.' },
  },
  {
    slug: 'overnight-lip-mask',
    name: 'Overnight Lip Mask',
    category: 'LIP_CARE',
    subtitle: 'Sleeping mask · 10 g',
    description: 'A thick, cushiony mask you sleep in. Wake up to soft, plump, ready-for-matte lips.',
    price: 1100,
    badge: 'Bestseller',
    details: ['10 g jar with spatula'],
    size: '10 g',
    shades: [
      { name: 'Berry', hex: '#C46A8C', stock: 9 },
      { name: 'Lilac', hex: '#D9B2EA', stock: 4 },
    ],
    lip: { benefit: 'Overnight repair · Deep hydration', ingredients: 'Shea butter, hyaluronic acid, berry extract', howToUse: 'Apply a generous layer before bed. Wipe off any excess in the morning.' },
  },
  {
    slug: 'tinted-lip-balm',
    name: 'Tinted Lip Balm',
    category: 'LIP_CARE',
    subtitle: 'SPF 15 · Everyday',
    description: 'Your everyday balm with a whisper of colour and SPF 15 for Nairobi sunshine.',
    price: 650,
    size: '4.5 g',
    shades: [
      { name: 'Bare', hex: '#D9A88E', stock: 12 },
      { name: 'Rosy', hex: '#D5808E', stock: 10 },
    ],
    lip: { benefit: 'SPF 15 · Hydrating', finish: 'sheer', coverage: 1, wearTime: '2 hours', ingredients: 'Beeswax, shea butter, zinc oxide', howToUse: 'Apply whenever lips feel dry, and before heading out in the sun.' },
  },
  {
    slug: 'liner-gloss-duo',
    name: 'Liner + Gloss Duo',
    category: 'BUNDLE',
    subtitle: 'Define Me Liner + Glass Glaze Gloss',
    description: 'The 90s brown-liner-and-gloss look in one box. Pick your pairing — save KSh 100 against buying them separately.',
    price: 1400,
    compareAt: 1500,
    badge: 'Save KSh 100',
    featured: true,
    details: ['1 × Define Me Lip Liner', '1 × Glass Glaze Lip Gloss'],
    size: 'Duo',
    shades: [
      { name: 'Nude Liner + Toffee Glaze', hex: '#A8735E', stock: 7 },
      { name: 'Chocolate + Crystal Clear', hex: '#5A3326', stock: 9 },
      { name: 'Mauve + Pink Sugar', hex: '#9A5A6E', stock: 3 },
    ],
    lip: { benefit: 'Liner + gloss · Save more', howToUse: 'Line your lips, smudge the liner inwards, then top with gloss in the centre.' },
  },
  {
    slug: 'the-glam-trio',
    name: 'The Glam Trio',
    category: 'BUNDLE',
    subtitle: 'Liner + matte lipstick + gloss',
    description: 'Everything for a full, long-lasting lip: liner to define, matte colour to last, gloss to finish. Arrives in a lilac gift box.',
    price: 2900,
    compareAt: 3200,
    badge: 'Gift ready',
    details: ['1 × Define Me Lip Liner', '1 × Velvet Kiss Matte Lipstick', '1 × Glass Glaze Lip Gloss', 'Lilac gift box'],
    size: 'Trio',
    shades: [
      { name: 'The Nude Edit', hex: '#B9806A', stock: 5 },
      { name: 'The Red Edit', hex: '#B3122E', stock: 4 },
      { name: 'The Berry Edit', hex: '#6B1F3E', stock: 2 },
    ],
    lip: { benefit: 'Full lip look · Gift box', howToUse: 'Line, fill with lipstick, let it set, then add gloss to the centre.' },
  },
  {
    slug: 'gloss-party-set',
    name: 'Gloss Party Set',
    category: 'BUNDLE',
    subtitle: 'Four mini glosses',
    description: 'Four mini Glass Glaze glosses — Crystal Clear, Toffee Glaze, Pink Sugar and Juicy Berry. One for every mood, and perfect for gifting.',
    price: 3200,
    compareAt: 3600,
    details: ['4 × 3 ml mini glosses'],
    size: '4 × 3 ml',
    shades: [{ name: 'Mixed set', hex: '#E59AB4', stock: 6 }],
    lip: { benefit: 'Four glosses · Gift ready', finish: 'gloss' },
  },
]

async function main() {
  // On Vercel builds (SEED_IF_EMPTY=1) only seed a brand-new database, never wipe live data.
  if (process.env.SEED_IF_EMPTY === '1') {
    const existing = await db.select({ id: s.products.id }).from(s.products).limit(1)
    if (existing.length > 0) {
      console.log('Database already has products, skipping seed.')
      return
    }
  }

  console.log('Seeding Imports by Steph…')

  // Wipe catalogue tables (orders too — this is for a fresh dev database)
  await db.delete(s.stories)
  await db.delete(s.hotspots)
  await db.delete(s.campaignProducts)
  await db.delete(s.campaigns)
  await db.delete(s.looks)
  await db.delete(s.pairings)
  await db.delete(s.orderItems)
  await db.delete(s.orders)
  await db.delete(s.reviews)
  await db.delete(s.variants)
  await db.delete(s.products)

  await ensureCategories()

  const bySlug: Record<string, string> = {}
  let order = 0
  for (const p of products) {
    const [created] = await db
      .insert(s.products)
      .values({
        slug: p.slug,
        name: p.name,
        categoryId: p.category,
        subtitle: p.subtitle,
        description: p.description,
        price: p.price,
        compareAt: p.compareAt,
        badge: p.badge,
        featured: p.featured ?? false,
        swatchNote: p.swatchNote,
        details: p.details ?? [],
        // Temporary illustrated shots from scripts/make-demo-images.mjs: packshot, swatches, shade lineup.
        // Replace them with real photos in Admin › Products.
        images: [1, 2, 3].map((n) => `/demo/products/${p.slug}-${n}.jpg`),
        sortOrder: order++,
        ...p.lip,
      })
      .returning({ id: s.products.id })
    bySlug[p.slug] = created.id
    await db.insert(s.variants).values(
      p.shades.map((sh, i) => ({
        productId: created.id,
        colour: sh.name,
        colourHex: sh.hex,
        size: p.size ?? 'Full size',
        stock: sh.stock ?? 5,
        sortOrder: i,
        sku: `IBS-${p.slug.slice(0, 12)}-${sh.name.slice(0, 8)}`.toUpperCase().replace(/[^A-Z0-9-]/g, ''),
      })),
    )
  }

  const pairs: [string, string[]][] = [
    ['velvet-kiss-matte-lipstick', ['define-me-lip-liner', 'glass-glaze-gloss', 'sugar-glow-lip-scrub']],
    ['satin-crush-lipstick', ['define-me-lip-liner', 'tinted-lip-balm']],
    ['glass-glaze-gloss', ['define-me-lip-liner', 'liner-gloss-duo', 'gloss-party-set']],
    ['lilac-shimmer-gloss', ['define-me-lip-liner', 'velvet-kiss-matte-lipstick']],
    ['define-me-lip-liner', ['glass-glaze-gloss', 'velvet-kiss-matte-lipstick', 'liner-gloss-duo']],
    ['cherry-drip-lip-oil', ['sugar-glow-lip-scrub', 'define-me-lip-liner']],
    ['sugar-glow-lip-scrub', ['overnight-lip-mask', 'tinted-lip-balm']],
    ['overnight-lip-mask', ['sugar-glow-lip-scrub', 'velvet-kiss-matte-lipstick']],
  ]
  for (const [from, tos] of pairs) {
    await db.insert(s.pairings).values(tos.map((to, i) => ({ fromId: bySlug[from], toId: bySlug[to], sortOrder: i })))
  }

  const [look] = await db
    .insert(s.looks)
    .values({
      slug: 'soft-glam-lip',
      title: 'The soft glam lip.',
      subtitle: 'Brown liner, a velvet nude and a drop of gloss in the centre. Everything she’s wearing is in stock today.',
      image: '/demo/looks/soft-glam-lip.jpg',
    })
    .returning()
  await db.insert(s.hotspots).values([
    { lookId: look.id, productId: bySlug['define-me-lip-liner'], x: 34, y: 58, sortOrder: 0 },
    { lookId: look.id, productId: bySlug['velvet-kiss-matte-lipstick'], x: 52, y: 64, sortOrder: 1 },
    { lookId: look.id, productId: bySlug['glass-glaze-gloss'], x: 66, y: 56, sortOrder: 2 },
  ])

  const now = Date.now()
  const [campaign] = await db
    .insert(s.campaigns)
    .values({
      title: 'The Lilac Drop',
      eyebrow: 'The Lilac Drop · New shades',
      headline: 'Glossy, juicy, totally you.',
      subheadline: 'New shimmer glosses, nudes made for melanin and our first Glam Trio. Launch prices for a limited time.',
      ctaLabel: 'Shop the drop',
      heroImage: '/demo/campaigns/lilac-drop.jpg',
      startsAt: new Date(now - 24 * 3600e3),
      endsAt: new Date(now + 9 * 24 * 3600e3),
      published: true,
      channels: ['WhatsApp', 'Instagram', 'TikTok'],
      lookId: look.id,
    })
    .returning()
  await db.insert(s.campaignProducts).values(
    ['lilac-shimmer-gloss', 'the-glam-trio', 'velvet-kiss-matte-lipstick', 'cherry-drip-lip-oil'].map((slug, i) => ({
      campaignId: campaign.id,
      productId: bySlug[slug],
      sortOrder: i,
    })),
  )

  // Homepage stories, one circle per kind of post. Swap for real photos and clips in Admin › Stories.
  await db.insert(s.stories).values([
    { group: 'New batch', media: '/demo/campaigns/lilac-drop.jpg', caption: 'The Lilac Drop just landed 💜', ctaLabel: 'Shop the drop', href: '/shop?sort=new', sortOrder: 0 },
    { group: 'New batch', media: '/demo/products/lilac-shimmer-gloss-2.jpg', caption: 'Lilac Shimmer Gloss, fresh out the box', href: '/product/lilac-shimmer-gloss', sortOrder: 1 },
    { group: 'Bestsellers', media: '/demo/products/velvet-kiss-matte-lipstick-1.jpg', caption: 'Your #1: Velvet Kiss Matte', href: '/product/velvet-kiss-matte-lipstick', sortOrder: 2 },
    { group: 'Bestsellers', media: '/demo/products/glass-glaze-gloss-1.jpg', caption: 'Glass Glaze, never sticky', href: '/product/glass-glaze-gloss', sortOrder: 3 },
    { group: 'Featured', media: '/demo/products/the-glam-trio-1.jpg', caption: 'The Glam Trio: liner, lipstick, gloss', ctaLabel: 'Get the trio', href: '/product/the-glam-trio', sortOrder: 4 },
    { group: 'Promo', media: '/demo/campaigns/lip-care.jpg', caption: 'Liner + gloss duos cost less together', ctaLabel: 'See bundles', href: '/shop/bundles', sortOrder: 5 },
  ])

  // Sample reviews so the review blocks render in development. Never seeded on a
  // production build (SEED_IF_EMPTY), because the store labels reviews “Verified buyer”.
  if (process.env.SEED_IF_EMPTY !== '1') await db.insert(s.reviews).values([
    { productId: bySlug['velvet-kiss-matte-lipstick'], name: 'Wanjiru', skinTone: 'Deep', shadeMatch: 2, body: 'Cocoa Kiss is THE nude for my skin. Wore it from 8 am to a dinner and it was still there.', approved: true },
    { productId: bySlug['glass-glaze-gloss'], name: 'Achieng', skinTone: 'Medium', shadeMatch: 2, body: 'Finally a gloss that isn’t sticky. My hair stopped getting glued to my face.', approved: true },
    { productId: bySlug['define-me-lip-liner'], name: 'Faith', skinTone: 'Deep', shadeMatch: 3, body: 'Chocolate liner + clear gloss is my whole personality now. A bit deeper than the photo but I love it.', approved: true },
    { productId: bySlug['lilac-shimmer-gloss'], name: 'Mercy', skinTone: 'Light', shadeMatch: 1, body: 'Lilac Dream is so pretty over a nude. Delivered to Kilimani the same afternoon!', approved: true },
  ])

  // Store settings — editable in Admin › Settings.
  const store: Record<string, unknown> = {
    delivery: DEFAULT_DELIVERY,
    sameDayCutoffHour: 14,
    lowStockThreshold: 3,
    announcement: 'Same-day delivery in Nairobi · M-Pesa or card · 100% authentic imports',
    boutiqueAddress: '[Pick-up point address], Nairobi',
    openingHours: '[Opening hours]',
    instagram: 'importsbysteph',
    tiktok: 'importsbysteph',
  }
  for (const [key, value] of Object.entries(store)) {
    await db.insert(s.settings).values({ key, value }).onConflictDoUpdate({ target: s.settings.key, set: { value } })
  }

  const email = process.env.ADMIN_EMAIL || 'owner@importsbysteph.co.ke'
  const password = process.env.ADMIN_PASSWORD || 'change-me'
  await db
    .insert(s.adminUsers)
    .values({ email, name: 'Steph', passwordHash: await bcrypt.hash(password, 10) })
    .onConflictDoNothing({ target: s.adminUsers.email })

  console.log(`Done: ${products.length} products, 1 look, 1 live campaign, 6 stories. Admin login: ${email}`)
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
