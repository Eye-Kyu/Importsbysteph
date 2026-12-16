'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { and, count, eq, inArray, notInArray, sql } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import { mkdir, writeFile } from 'node:fs/promises'
import { cloudinaryConfig, uploadToCloudinary } from '@/lib/cloudinary'
import path from 'node:path'
import { db, schema } from '@/db'
import { createSession, destroySession, requireAdmin } from '@/lib/auth'
import { rateLimit } from '@/lib/rate-limit'
import { HEARD_OTHER, isVideoUrl, normalizePhone, slugify } from '@/lib/format'
import { CATEGORY_TYPES, type CategoryType, type OrderStatus } from '@/db/schema'
import { headers } from 'next/headers'

const s = schema
export type ActionState = { ok?: boolean; error?: string; message?: string } | undefined

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const opt = (f: FormData, k: string) => str(f, k) || null
const num = (f: FormData, k: string) => {
  const v = str(f, k)
  return v === '' ? null : Number(v)
}
const bool = (f: FormData, k: string) => f.get(k) === 'on' || f.get(k) === 'true'
/** Parse a JSON form field; null when it's malformed or not an array. */
function parseJson<T extends unknown[]>(raw: string, fallback: T): T | null {
  if (!raw) return fallback
  try {
    const v = JSON.parse(raw)
    return Array.isArray(v) ? (v as T) : null
  } catch {
    return null
  }
}

function revalidateStore() {
  revalidatePath('/', 'layout')
}

/* ─── Auth ───────────────────────────────────────────── */

export async function login(_: ActionState, f: FormData): Promise<ActionState> {
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0] ?? 'local'
  if (!rateLimit(`login:${ip}`, 8, 15 * 60_000)) return { error: 'Too many attempts. Try again in 15 minutes.' }
  const email = str(f, 'email').toLowerCase()
  const user = await db.query.adminUsers.findFirst({ where: eq(s.adminUsers.email, email) })
  if (!user || !(await bcrypt.compare(str(f, 'password'), user.passwordHash))) return { error: 'That email and password don’t match.' }
  await createSession({ id: user.id, email: user.email, name: user.name })
  redirect('/admin')
}

export async function logout() {
  await destroySession()
  redirect('/admin/login')
}

export async function changePassword(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await requireAdmin()
  const next = str(f, 'next')
  if (next.length < 10) return { error: 'Use at least 10 characters.' }
  const user = await db.query.adminUsers.findFirst({ where: eq(s.adminUsers.id, me.id) })
  if (!user || !(await bcrypt.compare(str(f, 'current'), user.passwordHash))) return { error: 'Current password is wrong.' }
  await db.update(s.adminUsers).set({ passwordHash: await bcrypt.hash(next, 10) }).where(eq(s.adminUsers.id, me.id))
  return { ok: true, message: 'Password updated.' }
}

/* ─── Uploads ────────────────────────────────────────── */

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads')
const OK_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif', 'video/mp4': 'mp4' }

export async function uploadFile(f: FormData): Promise<{ url?: string; error?: string }> {
  await requireAdmin()
  const file = f.get('file')
  if (!(file instanceof File) || !file.size) return { error: 'No file' }
  const ext = OK_TYPES[file.type]
  if (!ext) return { error: 'Use a JPG, PNG, WebP, AVIF or MP4 file.' }
  if (file.size > 8 * 1024 * 1024) return { error: 'Keep files under 8 MB.' }
  // On Vercel the disk doesn't persist, so files go to Cloudinary when it's configured.
  if (cloudinaryConfig()) {
    try {
      return { url: await uploadToCloudinary(file) }
    } catch (e) {
      console.error('Cloudinary upload failed', e)
      return { error: 'The upload didn’t go through. Please try again.' }
    }
  }
  if (process.env.VERCEL) return { error: 'Photo uploads need Cloudinary on Vercel. Add CLOUDINARY_URL, or paste an image URL instead.' }
  await mkdir(UPLOAD_DIR, { recursive: true })
  const name = `${crypto.randomUUID()}.${ext}`
  await writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()))
  return { url: `/media/${name}` }
}

/* ─── Products ───────────────────────────────────────── */

type VariantInput = { id?: string; colour: string; colourHex: string; size: string; sku: string; stock: number; price: number | null; image?: string | null }

export async function saveProduct(_: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin()
  const id = opt(f, 'id')
  const name = str(f, 'name')
  if (!name) return { error: 'Give the product a name.' }
  const price = num(f, 'price')
  if (!price || price < 1) return { error: 'Set a price in KSh.' }
  let variants: VariantInput[]
  try {
    variants = JSON.parse(str(f, 'variants') || '[]')
  } catch {
    return { error: 'Variants could not be read.' }
  }
  if (!variants.length) return { error: 'Add at least one shade with stock.' }
  const images = parseJson<string[]>(str(f, 'images'), [])
  if (!images) return { error: 'The photos could not be read. Reload the page and try again.' }
  const categoryId = opt(f, 'categoryId')
  const brandId = opt(f, 'brandId')
  const slug = slugify(str(f, 'slug') || name)

  const data = {
    name,
    slug,
    categoryId,
    brandId,
    subtitle: opt(f, 'subtitle'),
    price,
    compareAt: num(f, 'compareAt'),
    badge: opt(f, 'badge'),
    featured: bool(f, 'featured'),
    active: bool(f, 'active'),
    details: str(f, 'details').split('\n').map((x) => x.trim()).filter(Boolean),
    images,
    // Description, swatch note and lip profile are no longer in the admin form.
    // Only write them when a form sends them, so editing a product keeps any existing values.
    ...(f.has('description') && { description: str(f, 'description') }),
    ...(f.has('swatchNote') && { swatchNote: opt(f, 'swatchNote') }),
    ...(f.has('benefit') && { benefit: opt(f, 'benefit') }),
    ...(f.has('finish') && { finish: opt(f, 'finish') }),
    ...(f.has('coverage') && { coverage: num(f, 'coverage') }),
    ...(f.has('wearTime') && { wearTime: opt(f, 'wearTime') }),
    ...(f.has('ingredients') && { ingredients: opt(f, 'ingredients') }),
    ...(f.has('howToUse') && { howToUse: opt(f, 'howToUse') }),
  }

  let productId: string
  try {
    productId = await db.transaction(async (tx) => {
      let pid = id
      if (pid) await tx.update(s.products).set(data).where(eq(s.products.id, pid))
      else pid = (await tx.insert(s.products).values({ description: '', ...data }).returning({ id: s.products.id }))[0].id

      const keep = variants.filter((v) => v.id).map((v) => v.id!)
      // Remove variants the owner deleted (order history keeps its own copy of names/sizes)
      await tx
        .delete(s.variants)
        .where(keep.length ? and(eq(s.variants.productId, pid), notInArray(s.variants.id, keep)) : eq(s.variants.productId, pid))
      for (const [i, v] of variants.entries()) {
        const row = {
          productId: pid,
          colour: v.colour.trim() || 'Default',
          colourHex: v.colourHex || '#C86FE6',
          size: v.size.trim() || 'Full size',
          sku: (v.sku || `${slug}-${v.colour}-${v.size}`).toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 40),
          stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
          price: v.price ? Math.floor(Number(v.price)) : null,
          image: typeof v.image === 'string' && v.image.trim() ? v.image.trim() : null,
          sortOrder: i,
        }
        if (v.id) await tx.update(s.variants).set(row).where(eq(s.variants.id, v.id))
        else await tx.insert(s.variants).values(row)
      }

      return pid
    })
  } catch (e) {
    const msg = String((e as Error).message ?? e)
    if (/unique|duplicate/i.test(msg)) return { error: 'That URL slug or a SKU is already used by another product.' }
    console.error(e)
    return { error: 'Could not save. Please try again.' }
  }
  revalidateStore()
  if (!id) redirect(`/admin/products/${productId}?saved=1`)
  return { ok: true, message: 'Saved' }
}

/** Hide a product from the store. It can be restored, or deleted for good from the Archived tab. */
export async function archiveProduct(f: FormData) {
  await requireAdmin()
  const id = str(f, 'id')
  await db.update(s.products).set({ active: false }).where(eq(s.products.id, id))
  revalidatePath('/admin', 'layout')
  revalidateStore()
  redirect('/admin/products?archived=1')
}

export async function restoreProduct(f: FormData) {
  await requireAdmin()
  const id = str(f, 'id')
  await db.update(s.products).set({ active: true }).where(eq(s.products.id, id))
  revalidatePath('/admin', 'layout')
  revalidateStore()
  redirect('/admin/products')
}

/**
 * Delete an archived product for good. Its shades, reviews and look/campaign links go with it;
 * past orders keep their own copy of the item name, shade, size and price.
 */
export async function deleteProductPermanently(_: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin()
  const id = str(f, 'id')
  const product = await db.query.products.findFirst({ where: eq(s.products.id, id), columns: { active: true } })
  if (!product) return { error: 'That product no longer exists.' }
  if (product.active) return { error: 'Archive the product first, then delete it.' }
  try {
    await db.delete(s.products).where(and(eq(s.products.id, id), eq(s.products.active, false)))
  } catch (e) {
    console.error('deleteProductPermanently failed', e)
    return { error: 'Could not delete. Please try again.' }
  }
  revalidatePath('/admin', 'layout')
  revalidateStore()
  redirect('/admin/products?archived=1')
}

export async function deleteAllArchived(_: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin()
  if (str(f, 'confirm') !== 'DELETE') return { error: 'Not confirmed.' }
  let n: number
  try {
    n = (await db.delete(s.products).where(eq(s.products.active, false)).returning({ id: s.products.id })).length
  } catch (e) {
    console.error('deleteAllArchived failed', e)
    return { error: 'Could not delete. Please try again.' }
  }
  revalidatePath('/admin', 'layout')
  revalidateStore()
  return { ok: true, message: n ? `Deleted ${n} archived product${n === 1 ? '' : 's'}.` : 'No archived products to delete.' }
}

/** Set one shade's stock from the Products list. */
export async function quickStock(_: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin()
  const id = str(f, 'variantId')
  const stock = Number(str(f, 'stock'))
  if (!Number.isInteger(stock) || stock < 0) return { error: 'Stock must be a whole number, 0 or more.' }
  const updated = await db.update(s.variants).set({ stock }).where(eq(s.variants.id, id)).returning({ id: s.variants.id })
  if (!updated.length) return { error: 'That shade no longer exists. Reload the page.' }
  revalidatePath('/admin', 'layout')
  revalidateStore()
  return { ok: true, message: `Stock set to ${stock}.` }
}

/* ─── Orders ─────────────────────────────────────────── */

export async function setOrderStatus(f: FormData) {
  await requireAdmin()
  const id = str(f, 'id')
  const status = str(f, 'status') as OrderStatus
  const allowed: OrderStatus[] = ['PROCESSING', 'DISPATCHED', 'DELIVERED', 'CANCELLED']
  if (!allowed.includes(status)) return
  await db.update(s.orders).set({ status }).where(eq(s.orders.id, id))
  revalidatePath('/admin', 'layout')
}

type SaleLine = { variantId: string; qty: number; price: number }
const SALE_PAYMENTS = ['CASH', 'MPESA', 'CARD'] as const

/** A sale made in person: recorded as paid and handed over, and stock comes off straight away. */
export async function recordSale(_: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin()
  let lines: SaleLine[]
  try {
    lines = JSON.parse(str(f, 'lines') || '[]')
  } catch {
    return { error: 'The items could not be read.' }
  }
  lines = lines.filter((l) => l.variantId && Number.isInteger(l.qty) && l.qty > 0)
  if (!lines.length) return { error: 'Add at least one item to the sale.' }
  if (lines.some((l) => !Number.isFinite(l.price) || l.price < 0)) return { error: 'Check the prices — they can’t be negative.' }
  const payment = str(f, 'payment') as (typeof SALE_PAYMENTS)[number]
  if (!SALE_PAYMENTS.includes(payment)) return { error: 'Choose how the client paid.' }
  const reference = opt(f, 'reference')?.toUpperCase() ?? null
  const rawPhone = str(f, 'phone')
  const phone = rawPhone ? normalizePhone(rawPhone) : ''
  if (phone === null) return { error: 'That phone number doesn’t look right. Use 07… or leave it blank.' }
  const heard = opt(f, 'heardFrom')
  const heardFrom = heard === HEARD_OTHER ? (opt(f, 'heardFromOther')?.slice(0, 60) ?? HEARD_OTHER) : heard

  // The same shade can be added twice; check stock against the combined quantity.
  const wanted = new Map<string, number>()
  for (const l of lines) wanted.set(l.variantId, (wanted.get(l.variantId) ?? 0) + l.qty)
  const variants = await db.query.variants.findMany({ where: inArray(s.variants.id, [...wanted.keys()]), with: { product: true } })
  for (const [vid, qty] of wanted) {
    const v = variants.find((x) => x.id === vid)
    if (!v) return { error: 'One of the items no longer exists. Reload the page and try again.' }
    if (qty > v.stock) return { error: `Only ${v.stock} left of ${v.product.name} · ${v.colour} (${v.size}).` }
  }

  const subtotal = lines.reduce((n, l) => n + Math.round(l.price) * l.qty, 0)
  let orderId: string
  try {
    orderId = await db.transaction(async (tx) => {
      const [o] = await tx
        .insert(s.orders)
        .values({
          channel: 'IN_STORE',
          heardFrom,
          customerName: str(f, 'customerName') || 'Walk-in customer',
          phone,
          deliveryMethod: 'In store',
          address: 'Collected in store',
          deliveryFee: 0,
          subtotal,
          total: subtotal,
          paymentMethod: payment,
          mpesaReceipt: reference,
          mpesaResultDesc: 'Sold in store',
          status: 'DELIVERED',
          paidAt: new Date(),
        })
        .returning({ id: s.orders.id })
      for (const l of lines) {
        const v = variants.find((x) => x.id === l.variantId)!
        await tx.insert(s.orderItems).values({
          orderId: o.id,
          productId: v.productId,
          variantId: v.id,
          name: v.product.name,
          colour: v.colour,
          size: v.size,
          price: Math.round(l.price),
          qty: l.qty,
        })
      }
      for (const [vid, qty] of wanted) {
        await tx
          .update(s.variants)
          .set({ stock: sql`GREATEST(${s.variants.stock} - ${qty}, 0)` })
          .where(eq(s.variants.id, vid))
      }
      return o.id
    })
  } catch (e) {
    console.error('recordSale failed', e)
    return { error: 'The sale couldn’t be saved. Please try again.' }
  }
  revalidatePath('/admin', 'layout')
  revalidateStore()
  redirect(`/admin/orders/${orderId}`)
}

/* ─── Categories & brands ───────────────────────────── */

const slugTaken = (e: unknown) => /unique|duplicate/i.test(String((e as Error)?.message ?? e))

export async function saveCategory(_: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin()
  const id = opt(f, 'id')
  const name = str(f, 'name')
  if (!name) return { error: 'Give the category a name, e.g. Blush.' }
  const type = str(f, 'type') as CategoryType
  const data = {
    name,
    slug: slugify(str(f, 'slug') || name),
    type: CATEGORY_TYPES.includes(type) ? type : 'other',
    tagline: opt(f, 'tagline'),
    description: opt(f, 'description'),
    image: opt(f, 'image'),
    showOnHome: bool(f, 'showOnHome'),
    sortOrder: num(f, 'sortOrder') ?? 0,
  }
  if (!data.slug) return { error: 'The web address needs letters or numbers.' }
  let cid = id
  try {
    if (cid) await db.update(s.categories).set(data).where(eq(s.categories.id, cid))
    else cid = (await db.insert(s.categories).values(data).returning({ id: s.categories.id }))[0].id
  } catch (e) {
    if (slugTaken(e)) return { error: 'Another category already uses that web address. Change the name or slug.' }
    console.error(e)
    return { error: 'Could not save. Please try again.' }
  }
  revalidatePath('/admin', 'layout')
  revalidateStore()
  if (!id) redirect(`/admin/categories/${cid}?saved=1`)
  return { ok: true, message: 'Saved' }
}

export async function deleteCategory(_: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin()
  const id = str(f, 'id')
  const [{ n }] = await db.select({ n: count() }).from(s.products).where(eq(s.products.categoryId, id))
  if (n) return { error: `${n} product${n === 1 ? ' is' : 's are'} still in this category. Move ${n === 1 ? 'it' : 'them'} to another category first.` }
  await db.delete(s.categories).where(eq(s.categories.id, id))
  revalidatePath('/admin', 'layout')
  revalidateStore()
  redirect('/admin/categories')
}

export async function saveBrand(_: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin()
  const id = opt(f, 'id')
  const name = str(f, 'name')
  if (!name) return { error: 'Give the brand a name, e.g. Rhode.' }
  const data = {
    name,
    slug: slugify(str(f, 'slug') || name),
    logo: opt(f, 'logo'),
    description: opt(f, 'description'),
    sortOrder: num(f, 'sortOrder') ?? 0,
  }
  if (!data.slug) return { error: 'The web address needs letters or numbers.' }
  let bid = id
  try {
    if (bid) await db.update(s.brands).set(data).where(eq(s.brands.id, bid))
    else bid = (await db.insert(s.brands).values(data).returning({ id: s.brands.id }))[0].id
  } catch (e) {
    if (slugTaken(e)) return { error: 'Another brand already uses that web address. Change the name or slug.' }
    console.error(e)
    return { error: 'Could not save. Please try again.' }
  }
  revalidatePath('/admin', 'layout')
  revalidateStore()
  if (!id) redirect(`/admin/brands/${bid}?saved=1`)
  return { ok: true, message: 'Saved' }
}

export async function deleteBrand(_: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin()
  const id = str(f, 'id')
  const [{ n }] = await db.select({ n: count() }).from(s.products).where(eq(s.products.brandId, id))
  if (n) return { error: `${n} product${n === 1 ? ' still uses' : 's still use'} this brand. Change ${n === 1 ? 'it' : 'them'} to another brand or “No brand” first.` }
  await db.delete(s.brands).where(eq(s.brands.id, id))
  revalidatePath('/admin', 'layout')
  revalidateStore()
  redirect('/admin/brands')
}

/* ─── Campaigns ──────────────────────────────────────── */

export async function saveCampaign(_: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin()
  const id = opt(f, 'id')
  const startsAt = new Date(str(f, 'startsAt'))
  const endsAt = new Date(str(f, 'endsAt'))
  if (isNaN(+startsAt) || isNaN(+endsAt)) return { error: 'Set when the campaign starts and ends.' }
  if (endsAt <= startsAt) return { error: 'The end must be after the start.' }
  if (!str(f, 'headline')) return { error: 'Write a headline for the homepage.' }
  const productIds = parseJson<string[]>(str(f, 'products'), [])
  if (!productIds) return { error: 'The product list could not be read. Reload the page and try again.' }
  const data = {
    title: str(f, 'title') || str(f, 'headline'),
    eyebrow: opt(f, 'eyebrow'),
    headline: str(f, 'headline'),
    subheadline: opt(f, 'subheadline'),
    heroImage: opt(f, 'heroImage'),
    ctaLabel: str(f, 'ctaLabel') || 'Shop the drop',
    startsAt,
    endsAt,
    showStockNudges: bool(f, 'showStockNudges'),
    showCountdown: bool(f, 'showCountdown'),
    enableFullLook: bool(f, 'enableFullLook'),
    earlyAccessHours: num(f, 'earlyAccessHours') ?? 0,
    channels: f.getAll('channels').map(String),
    published: bool(f, 'published'),
    lookId: opt(f, 'lookId'),
  }
  let cid: string
  try {
    cid = await db.transaction(async (tx) => {
      let cid = id
      if (cid) await tx.update(s.campaigns).set(data).where(eq(s.campaigns.id, cid))
      else cid = (await tx.insert(s.campaigns).values(data).returning({ id: s.campaigns.id }))[0].id
      await tx.delete(s.campaignProducts).where(eq(s.campaignProducts.campaignId, cid))
      // De-duplicate: the same product twice would break the (campaign, product) key.
      const unique = [...new Set(productIds)]
      if (unique.length) await tx.insert(s.campaignProducts).values(unique.map((productId, i) => ({ campaignId: cid!, productId, sortOrder: i })))
      return cid
    })
  } catch (e) {
    console.error('saveCampaign failed', e)
    return { error: 'Could not save. A chosen product may have been deleted — reload and try again.' }
  }
  revalidateStore()
  if (!id) redirect(`/admin/campaigns/${cid}?saved=1`)
  return { ok: true, message: data.published ? 'Saved — it goes live on schedule.' : 'Saved as a draft.' }
}

export async function deleteCampaign(f: FormData) {
  await requireAdmin()
  await db.delete(s.campaigns).where(eq(s.campaigns.id, str(f, 'id')))
  revalidateStore()
  redirect('/admin/campaigns')
}

/* ─── Looks ──────────────────────────────────────────── */

export async function saveLook(_: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin()
  const id = opt(f, 'id')
  const title = str(f, 'title')
  if (!title) return { error: 'Give the look a title.' }
  const spots = parseJson<{ productId: string; x: number; y: number }[]>(str(f, 'spots'), [])
  if (!spots) return { error: 'The hotspots could not be read. Reload the page and try again.' }
  const data = { title, slug: slugify(str(f, 'slug') || title), subtitle: opt(f, 'subtitle'), image: opt(f, 'image'), active: bool(f, 'active') }
  let lid: string
  try {
    lid = await db.transaction(async (tx) => {
      let lid = id
      if (lid) await tx.update(s.looks).set(data).where(eq(s.looks.id, lid))
      else lid = (await tx.insert(s.looks).values(data).returning({ id: s.looks.id }))[0].id
      await tx.delete(s.hotspots).where(eq(s.hotspots.lookId, lid))
      if (spots.length) await tx.insert(s.hotspots).values(spots.map((h, i) => ({ lookId: lid!, productId: h.productId, x: h.x, y: h.y, sortOrder: i })))
      return lid
    })
  } catch (e) {
    if (slugTaken(e)) return { error: 'That slug is already used by another look.' }
    console.error('saveLook failed', e)
    return { error: 'Could not save. Please try again.' }
  }
  revalidateStore()
  if (!id) redirect(`/admin/looks/${lid}?saved=1`)
  return { ok: true, message: 'Saved' }
}

export async function deleteLook(f: FormData) {
  await requireAdmin()
  await db.delete(s.looks).where(eq(s.looks.id, str(f, 'id')))
  revalidateStore()
  redirect('/admin/looks')
}

/* ─── Stories ────────────────────────────────────────── */

export async function saveStory(_: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin()
  const id = opt(f, 'id')
  const group = str(f, 'group')
  const media = str(f, 'media')
  if (!group) return { error: 'Give the story a circle name, e.g. New batch.' }
  if (!media) return { error: 'Upload a photo or a short video.' }
  const expires = str(f, 'expiresAt')
  const data = {
    group: group.slice(0, 24),
    media,
    mediaType: (isVideoUrl(media) ? 'video' : 'image') as 'image' | 'video',
    caption: opt(f, 'caption'),
    ctaLabel: opt(f, 'ctaLabel'),
    href: opt(f, 'href'),
    durationSec: Math.min(15, Math.max(2, num(f, 'durationSec') ?? 5)),
    sortOrder: num(f, 'sortOrder') ?? 0,
    active: bool(f, 'active'),
    // The story stays up until the end of that day, Nairobi time.
    expiresAt: expires ? new Date(`${expires}T23:59:59+03:00`) : null,
  }
  let sid = id
  try {
    if (sid) await db.update(s.stories).set(data).where(eq(s.stories.id, sid))
    else sid = (await db.insert(s.stories).values(data).returning({ id: s.stories.id }))[0].id
  } catch (e) {
    console.error('saveStory failed', e)
    return { error: 'Could not save. Please try again.' }
  }
  revalidateStore()
  if (!id) redirect(`/admin/stories/${sid}?saved=1`)
  return { ok: true, message: 'Saved' }
}

export async function deleteStory(f: FormData) {
  await requireAdmin()
  await db.delete(s.stories).where(eq(s.stories.id, str(f, 'id')))
  revalidateStore()
  redirect('/admin/stories')
}

/* ─── Reviews ────────────────────────────────────────── */

export async function addReview(_: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin()
  const productId = str(f, 'productId')
  const body = str(f, 'body')
  if (!productId || !body || !str(f, 'name')) return { error: 'Product, name and review are required.' }
  await db.insert(s.reviews).values({ productId, name: str(f, 'name'), body, skinTone: opt(f, 'skinTone'), shadeMatch: num(f, 'shadeMatch'), approved: true })
  revalidateStore()
  return { ok: true, message: 'Review published.' }
}

export async function setReview(f: FormData) {
  await requireAdmin()
  const id = str(f, 'id')
  if (str(f, 'op') === 'delete') await db.delete(s.reviews).where(eq(s.reviews.id, id))
  else await db.update(s.reviews).set({ approved: str(f, 'op') === 'approve' }).where(eq(s.reviews.id, id))
  revalidateStore()
}

/* ─── Settings ───────────────────────────────────────── */

export async function saveSettings(_: ActionState, f: FormData): Promise<ActionState> {
  await requireAdmin()
  const raw = parseJson<{ id?: string; title?: string; sub?: string; fee?: number }[]>(str(f, 'delivery'), [])
  if (!raw) return { error: 'The delivery options could not be read. Reload the page and try again.' }
  const seen = new Set<string>()
  const delivery = raw
    .filter((d) => d.title?.trim())
    .map((d) => {
      let id = d.id || slugify(d.title!)
      while (seen.has(id)) id += '-2'
      seen.add(id)
      return { id, title: d.title!.trim(), sub: (d.sub ?? '').trim(), fee: Math.max(0, Math.round(Number(d.fee) || 0)) }
    })
  if (!delivery.length) return { error: 'Keep at least one delivery option.' }
  const values: Record<string, unknown> = {
    delivery,
    sameDayCutoffHour: num(f, 'sameDayCutoffHour') ?? 14,
    lowStockThreshold: num(f, 'lowStockThreshold') ?? 3,
    announcement: str(f, 'announcement'),
    boutiqueAddress: str(f, 'boutiqueAddress'),
    openingHours: str(f, 'openingHours'),
    instagram: str(f, 'instagram').replace(/^@/, ''),
    tiktok: str(f, 'tiktok').replace(/^@/, ''),
  }
  for (const [key, value] of Object.entries(values)) {
    await db.insert(s.settings).values({ key, value }).onConflictDoUpdate({ target: s.settings.key, set: { value } })
  }
  revalidateStore()
  return { ok: true, message: 'Settings saved.' }
}

/** Used by the product picker */
export async function productsByIds(ids: string[]) {
  await requireAdmin()
  if (!ids.length) return []
  return db.select({ id: s.products.id, name: s.products.name }).from(s.products).where(inArray(s.products.id, ids))
}
