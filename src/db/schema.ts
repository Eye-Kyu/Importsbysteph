import { relations, sql } from 'drizzle-orm'
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

const id = () =>
  text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID())

const createdAt = () => timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date())

export const categoryEnum = pgEnum('category', ['LIPSTICK', 'LIP_GLOSS', 'LIP_LINER', 'LIP_OIL', 'LIP_CARE', 'BUNDLE'])
export const orderStatusEnum = pgEnum('order_status', [
  'PENDING_PAYMENT',
  'PAID',
  'FAILED',
  'PROCESSING',
  'DISPATCHED',
  'DELIVERED',
  'CANCELLED',
])
export const paymentMethodEnum = pgEnum('payment_method', ['MPESA', 'CARD', 'CASH'])

/** The old fixed categories; kept only for the legacy column below. */
export type LegacyCategory = (typeof categoryEnum.enumValues)[number]

/** How the store treats a category: Lip Match uses colour and liner; bundles get their own homepage row. */
export const CATEGORY_TYPES = ['colour', 'liner', 'care', 'bundle', 'other'] as const
export type CategoryType = (typeof CATEGORY_TYPES)[number]

export const categories = pgTable('categories', {
  id: id(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  /** Intro on the Shop page */
  description: text('description'),
  /** Short line under the homepage circle, e.g. “Glass shine” */
  tagline: text('tagline'),
  /** Homepage circle photo; falls back to a product photo */
  image: text('image'),
  showOnHome: boolean('show_on_home').notNull().default(true),
  type: text('type').$type<CategoryType>().notNull().default('other'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: createdAt(),
})

export const brands = pgTable('brands', {
  id: id(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  logo: text('logo'),
  description: text('description'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: createdAt(),
})
export type OrderStatus = (typeof orderStatusEnum.enumValues)[number]

export const products = pgTable(
  'products',
  {
    id: id(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    /** Old fixed category, no longer written. Kept so the switch-over is safe; drop in a later release. */
    legacyCategory: categoryEnum('category'),
    categoryId: text('category_id').references(() => categories.id, { onDelete: 'set null' }),
    brandId: text('brand_id').references(() => brands.id, { onDelete: 'set null' }),
    subtitle: text('subtitle'),
    description: text('description').notNull(),
    price: integer('price').notNull(), // KSh, whole shillings
    compareAt: integer('compare_at'),
    images: text('images').array().notNull().default(sql`'{}'::text[]`),
    badge: text('badge'),
    featured: boolean('featured').notNull().default(false),
    active: boolean('active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    /** e.g. “Swatched on medium-deep skin” — shown on the gallery */
    swatchNote: text('swatch_note'),
    details: text('details').array().notNull().default(sql`'{}'::text[]`),
    // Lip profile
    benefit: text('benefit'), // short tagline: “Hydrating · Glass-shine finish”
    finish: text('finish'), // matte | satin | gloss | shimmer | sheer
    coverage: integer('coverage'), // 1 sheer … 5 full
    wearTime: text('wear_time'),
    ingredients: text('ingredients'),
    howToUse: text('how_to_use'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('products_category_idx').on(t.categoryId, t.active), index('products_brand_idx').on(t.brandId)],
)

export const variants = pgTable(
  'variants',
  {
    id: id(),
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    colour: text('colour').notNull(), // the shade name
    colourHex: text('colour_hex').notNull().default('#1A1617'),
    size: text('size').notNull(),
    sku: text('sku').notNull().unique(),
    stock: integer('stock').notNull().default(0),
    price: integer('price'), // overrides product price (mini vs full size)
    /** Photo of this shade; every size row of the same shade carries the same one. */
    image: text('image'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [index('variants_product_idx').on(t.productId)],
)

export const pairings = pgTable(
  'pairings',
  {
    fromId: text('from_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    toId: text('to_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.fromId, t.toId] })],
)

export const looks = pgTable('looks', {
  id: id(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  subtitle: text('subtitle'),
  image: text('image'),
  active: boolean('active').notNull().default(true),
  createdAt: createdAt(),
})

export const hotspots = pgTable('hotspots', {
  id: id(),
  lookId: text('look_id')
    .notNull()
    .references(() => looks.id, { onDelete: 'cascade' }),
  productId: text('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  x: real('x').notNull(), // % from left
  y: real('y').notNull(), // % from top
  sortOrder: integer('sort_order').notNull().default(0),
})

export const campaigns = pgTable('campaigns', {
  id: id(),
  title: text('title').notNull(),
  eyebrow: text('eyebrow'),
  headline: text('headline').notNull(),
  subheadline: text('subheadline'),
  heroImage: text('hero_image'),
  ctaLabel: text('cta_label').notNull().default('Shop the drop'),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
  showStockNudges: boolean('show_stock_nudges').notNull().default(true),
  showCountdown: boolean('show_countdown').notNull().default(true),
  enableFullLook: boolean('enable_full_look').notNull().default(true),
  earlyAccessHours: integer('early_access_hours').notNull().default(0),
  channels: text('channels').array().notNull().default(sql`'{}'::text[]`),
  published: boolean('published').notNull().default(false),
  lookId: text('look_id').references(() => looks.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const campaignProducts = pgTable(
  'campaign_products',
  {
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.campaignId, t.productId] })],
)

export const orders = pgTable(
  'orders',
  {
    id: id(),
    number: serial('number').notNull(),
    customerName: text('customer_name').notNull(),
    phone: text('phone').notNull(), // 2547XXXXXXXX
    email: text('email'),
    deliveryMethod: text('delivery_method').notNull(),
    address: text('address').notNull(),
    deliveryFee: integer('delivery_fee').notNull(),
    subtotal: integer('subtotal').notNull(),
    total: integer('total').notNull(),
    giftWrap: boolean('gift_wrap').notNull().default(false),
    giftNote: text('gift_note'),
    paymentMethod: paymentMethodEnum('payment_method').notNull().default('MPESA'),
    /** ONLINE = checkout on the store; IN_STORE = sold in person, recorded from the admin. */
    channel: text('channel').$type<'ONLINE' | 'IN_STORE'>().notNull().default('ONLINE'),
    /** Answer to “Where did you hear about us?” (optional). */
    heardFrom: text('heard_from'),
    status: orderStatusEnum('status').notNull().default('PENDING_PAYMENT'),
    mpesaCheckoutRequestId: text('mpesa_checkout_request_id'),
    mpesaMerchantRequestId: text('mpesa_merchant_request_id'),
    mpesaReceipt: text('mpesa_receipt'),
    mpesaResultDesc: text('mpesa_result_desc'),
    /** Card payments: the Paystack transaction reference (one per attempt). */
    paymentReference: text('payment_reference'),
    stkSentAt: timestamp('stk_sent_at', { withTimezone: true }),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('orders_number_idx').on(t.number),
    uniqueIndex('orders_checkout_idx').on(t.mpesaCheckoutRequestId),
    uniqueIndex('orders_payment_ref_idx').on(t.paymentReference),
    index('orders_status_idx').on(t.status, t.createdAt),
  ],
)

export const orderItems = pgTable('order_items', {
  id: id(),
  orderId: text('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  productId: text('product_id').references(() => products.id, { onDelete: 'set null' }),
  variantId: text('variant_id').references(() => variants.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  colour: text('colour').notNull(),
  size: text('size').notNull(),
  price: integer('price').notNull(),
  qty: integer('qty').notNull(),
})

/** Instagram-style stories on the homepage. Slides with the same `group` share one circle. */
export const stories = pgTable(
  'stories',
  {
    id: id(),
    group: text('group').notNull(), // circle label: New batch, Bestsellers, Featured, Promo…
    media: text('media').notNull(),
    mediaType: text('media_type').$type<'image' | 'video'>().notNull().default('image'),
    caption: text('caption'),
    ctaLabel: text('cta_label'),
    href: text('href'),
    durationSec: integer('duration_sec').notNull().default(5),
    sortOrder: integer('sort_order').notNull().default(0),
    active: boolean('active').notNull().default(true),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index('stories_order_idx').on(t.active, t.sortOrder)],
)

/** Only reviews from real customers, shown once the owner approves them. */
export const reviews = pgTable('reviews', {
  id: id(),
  productId: text('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  skinTone: text('skin_tone'),
  shadeMatch: integer('shade_match'), // 1 lighter than pictured · 2 true to picture · 3 darker
  body: text('body').notNull(),
  approved: boolean('approved').notNull().default(false),
  createdAt: createdAt(),
})

export const subscribers = pgTable('subscribers', {
  id: id(),
  contact: text('contact').notNull().unique(),
  createdAt: createdAt(),
})

export const adminUsers = pgTable('admin_users', {
  id: id(),
  email: text('email').notNull().unique(),
  name: text('name').notNull().default('Owner'),
  passwordHash: text('password_hash').notNull(),
  createdAt: createdAt(),
})

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
})

/* ─── Relations (for db.query.*) ─────────────────────────── */

export const categoriesRelations = relations(categories, ({ many }) => ({ products: many(products) }))
export const brandsRelations = relations(brands, ({ many }) => ({ products: many(products) }))
export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  brand: one(brands, { fields: [products.brandId], references: [brands.id] }),
  variants: many(variants),
  pairings: many(pairings, { relationName: 'from' }),
  reviews: many(reviews),
}))
export const variantsRelations = relations(variants, ({ one }) => ({
  product: one(products, { fields: [variants.productId], references: [products.id] }),
}))
export const pairingsRelations = relations(pairings, ({ one }) => ({
  from: one(products, { fields: [pairings.fromId], references: [products.id], relationName: 'from' }),
  to: one(products, { fields: [pairings.toId], references: [products.id] }),
}))
export const looksRelations = relations(looks, ({ many }) => ({ hotspots: many(hotspots) }))
export const hotspotsRelations = relations(hotspots, ({ one }) => ({
  look: one(looks, { fields: [hotspots.lookId], references: [looks.id] }),
  product: one(products, { fields: [hotspots.productId], references: [products.id] }),
}))
export const campaignsRelations = relations(campaigns, ({ one, many }) => ({
  look: one(looks, { fields: [campaigns.lookId], references: [looks.id] }),
  products: many(campaignProducts),
}))
export const campaignProductsRelations = relations(campaignProducts, ({ one }) => ({
  campaign: one(campaigns, { fields: [campaignProducts.campaignId], references: [campaigns.id] }),
  product: one(products, { fields: [campaignProducts.productId], references: [products.id] }),
}))
export const ordersRelations = relations(orders, ({ many }) => ({ items: many(orderItems) }))
export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
  variant: one(variants, { fields: [orderItems.variantId], references: [variants.id] }),
}))
export const reviewsRelations = relations(reviews, ({ one }) => ({
  product: one(products, { fields: [reviews.productId], references: [products.id] }),
}))

export type Product = typeof products.$inferSelect
export type Category = typeof categories.$inferSelect
export type Brand = typeof brands.$inferSelect
export type Variant = typeof variants.$inferSelect
export type Campaign = typeof campaigns.$inferSelect
export type Order = typeof orders.$inferSelect
export type OrderItem = typeof orderItems.$inferSelect
export type Look = typeof looks.$inferSelect
export type Hotspot = typeof hotspots.$inferSelect
export type Story = typeof stories.$inferSelect
