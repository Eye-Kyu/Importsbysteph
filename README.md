# Imports by Steph — Glam Shop

A storefront and owner admin for Imports by Steph, a Nairobi shop selling lip cosmetics: lipsticks, glosses, liners, lip oils, lip care and bundles. The palette is lilac (#E2A9F1), black and white. The site works on phones, tablets and desktops, has Light and Dark modes, takes M-Pesa payments through STK push, and the owner runs drops and campaigns from an admin panel.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Motion · PostgreSQL with Drizzle ORM · Safaricom Daraja.

---

## 1. Run it locally

You need **Node 20 or newer** and a **PostgreSQL** database. Any of these works: a local Postgres, Supabase, Neon or Railway.

```bash
npm install
cp .env.example .env          # then fill in DATABASE_URL, AUTH_SECRET, ADMIN_* and NEXT_PUBLIC_WHATSAPP
npm run db:push               # creates the tables
npm run db:seed               # sample lip catalogue, a live campaign, a lip look and the admin account
npm run dev                   # http://localhost:3000
```

- **Store:** http://localhost:3000
- **Admin:** http://localhost:3000/admin. Sign in with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` values that were in `.env` when you seeded. After the first sign-in, change the password under **Settings**.

`MPESA_MOCK="true"` is the default. In mock mode, checkout sends a fake STK push and marks the order paid after about 5 seconds, so you can test the whole flow without Daraja keys.

> ⚠️ `npm run db:seed` **wipes the products, orders and campaigns** before it inserts the sample data. Run it on a fresh database only.

**Temporary demo data.** Run `npm run db:seed:demo` after `db:seed` to fill the admin with 23 orders across every status, including sales today and over the last 7 days. It also adds 12 Glam List subscribers, 9 reviews (2 of them hidden, to show moderation), a scheduled campaign, an ended campaign, a draft campaign and a second lip look. It doesn't change stock levels. Running it again replaces the demo data. Run `npm run db:seed:demo -- --remove` to delete exactly those rows before launch.

---

## 2. Going live with M-Pesa

1. Create an app at https://developer.safaricom.co.ke and turn on **M-Pesa Express (STK push)**.
2. In `.env`, set:
   - `MPESA_MOCK="false"`
   - `MPESA_CONSUMER_KEY` and `MPESA_CONSUMER_SECRET`
   - `MPESA_SHORTCODE` and `MPESA_PASSKEY`
   - `MPESA_ENV="sandbox"` for testing, `"production"` when live
3. Set `MPESA_CALLBACK_URL` to `https://<your-domain>/api/mpesa/callback`. Set `MPESA_CALLBACK_TOKEN` to a long random string; the app checks this token on every callback.
   - In development, expose your machine with `ngrok http 3000` or `cloudflared tunnel` and use that HTTPS URL.
4. For a **Till number** (Buy Goods):
   - set `MPESA_TRANSACTION_TYPE="CustomerBuyGoodsOnline"`
   - set `MPESA_SHORTCODE` to the store number
   - set `MPESA_PARTY_B` to the till number

**How payment works:**
- Prices and stock are always re-read from the database when an order is placed.
- The order is created as *pending* and an STK push is sent.
- The checkout polls `/api/orders/:id`.
- When Safaricom's callback arrives, the order becomes **PAID** and stock is reduced. This runs in a single transaction and only takes effect once per order.
- If the callback hasn't arrived after 20 seconds (for example, local dev without a tunnel), the server asks Daraja for the result directly.
- Underpaid callbacks are marked as failed.
- A customer whose payment fails can resend the prompt to the same or a different number.

### Card payments (Paystack)

Customers can pay by Visa or Mastercard through Paystack, in KES. See `src/lib/card.ts`.

- **Test mode (default in development):** with `CARD_MOCK="true"` and no key, choosing Card at checkout opens a built-in test page, `/pay/test/<order>`. There you can approve the payment or simulate a declined card. Test mode is switched off in production builds.
- **Going live:**
  1. Create a Paystack account for Kenya.
  2. Set `PAYSTACK_SECRET_KEY` (an `sk_test_…` key first, then `sk_live_…`).
  3. In Paystack › Settings › API Keys & Webhooks, add the webhook URL `https://<your-domain>/api/paystack/webhook`.
- **How it works:**
  - The order is created as *pending* and the customer pays on Paystack's own page, so the shop never sees the card number.
  - Afterwards the customer returns to `/order/<id>`. The order becomes **PAID** when the server verifies the payment with Paystack, either on that page or when the signed webhook arrives, whichever comes first.
  - The amount Paystack received must match the order total.
  - If a card is declined, the customer can try again from the order page.
- **No key, `CARD_MOCK` off:** Card shows as "Coming soon".

### WhatsApp order messages

When an order is **paid** (M-Pesa or card), two WhatsApp messages go out once:

- **To the client:** a thank-you brief with the order number, items, delivery or pick-up method and total, a heartfelt note, and the *Thank you!* sticker.
- **To Steph** (`NEXT_PUBLIC_WHATSAPP`, 254708995921): a *New sale!* alert with the full order brief: items, delivery method and address, gift wrap, payment receipt, total and a link to the order in the admin.

**Without API keys** (default), nothing is sent automatically. Instead, the client's thank-you page shows **Send Steph my order brief on WhatsApp**, and each admin order has **Send thank-you brief** (opens WhatsApp with the message ready for the client).

**To send automatically** through the WhatsApp Business Cloud API:

1. In Meta Business › WhatsApp Manager, add a sender number. It can't be Steph's personal WhatsApp, because she receives the alerts.
2. Create two templates (category *Utility*, language *English*), each with an **Image** header. The app sends `/brand/sticker-thanks.png` and `/brand/sticker-sale.png` from your site as the headers.
   - `order_thank_you` body:
     ```
     💄✨ Thank you, {{1}}! ✨💄
     Your Imports by Steph order #{{2}} is confirmed and paid. 🎀
     🛍️ {{3}}
     🚚 {{4}}
     💰 Total: {{5}}
     Every order is packed by hand with so much love. Thank you for trusting us with your glam and for supporting a small business. We can't wait to see it on your lips! 💜
     — Steph & the Imports by Steph family 🌸
     ```
   - `new_sale_alert` body:
     ```
     🎉💸 Ka-ching! A new sale 💸🎉
     🧾 Order #{{1}} · {{2}} · {{3}}
     👤 {{4}}
     🚚 {{5}}
     🛍️ {{6}}
     🎁 {{7}}
     👉 {{8}}
     ```
3. Set `WHATSAPP_TOKEN` (a permanent System User token) and `WHATSAPP_PHONE_NUMBER_ID`. `NEXT_PUBLIC_SITE_URL` must be the public https address, so Meta can fetch the header images.

The separate sticker message (`/brand/sticker-thanks.webp`) only arrives if the client has messaged the shop's number in the last 24 hours; WhatsApp blocks free-form messages otherwise. The template's image header carries the sticker either way. Redraw the stickers with `node scripts/make-sticker.mjs`.

---

## 3. Deploying

- **A VPS or Railway/Render (recommended):** run `npm run build`, then `npm start`.
  - Photos uploaded in the admin are saved to `./uploads`, or to `UPLOAD_DIR` if you set it. They are served from `/media/...`.
  - Keep that folder on a persistent disk.
- **Vercel (the chosen host):** the database is Neon (Studio-Mizani org, project `imports-by-steph`, Frankfurt) and admin uploads go to Cloudinary.
  - In Vercel › Project › Settings › Environment Variables, add everything in `.env.example`. Use the pooled Neon URL for `DATABASE_URL` and the direct one for `DATABASE_URL_UNPOOLED`, and add `CLOUDINARY_URL`.
  - `vercel-build` runs `drizzle-kit push`, seeds only an empty database, then builds.
  - Without `CLOUDINARY_URL` on Vercel, the admin refuses uploads, because they would vanish on the next deploy. You can still paste image URLs.
- If you update the schema later, run `npm run db:push` against the production database, or use `db:generate` and `db:migrate` for versioned migrations.

---

## 4. What's built

### Storefront

| Page | What it does |
|---|---|
| `/` | Campaign hero with a countdown, promise marquee, Instagram-style **Stories** (tap through photos and short videos), five category circles (Lipsticks, Gloss, Liners, Lip Care, Bundles), *Just landed*, a black **Lip Match** band, *Better together* bundles, *Swatched by you* |
| `/shop`, `/shop/[category]` | Category chips (lipstick, lip-gloss, lip-liner, lip-oil, lip-care, bundles) and sorting; search with `?q=` |
| `/product/[slug]` | Gallery, **shade picker** with real swatch colours and per-shade stock, **Shade guide** drawer, Lip profile (finish, coverage and wear meters, benefit tags, how to wear it), *Better together* pairings, reviews with skin tone and a *shade vs. photos* scale |
| `/lip-match` | A 3-question **Lip Match** quiz (skin tone → vibe → finish). It recommends a shade **and** the closest liner, with one-tap “Add the combo” |
| `/checkout` | One page, no account. The delivery zones are listed with fees, M-Pesa STK push, retry on failure, gift note |
| `/order/[id]`, `/wishlist`, `/help` | Order confirmation with a thank-you sticker, saved items, delivery zones, no-returns policy, authenticity |

**How Lip Match picks a shade.** It reads each shade's swatch colour (the hex in Admin › Products) and sorts it into nude, brown, pink, red or berry. It then scores every in-stock shade against the customer's answers: shade family, the product's finish, and how light or deep the shade is for their skin tone. Add a new shade with an accurate swatch colour and the quiz can recommend it straight away. See `src/lib/shade.ts`.

### Light and Dark mode

- The theme follows the device setting until the customer taps the switch. Their choice is remembered.
- The switch uses a circular reveal.
- The logo swaps between black (light mode) and lilac (dark mode). The logo files are generated from `public/imports bysteph.jpeg` by `node scripts/make-logo.mjs`.
- #E2A9F1 is used for fills (buttons, the marquee, the announcement bar in dark mode). Text accents in light mode use a deeper lilac (#7E3396), because #E2A9F1 on white is too pale to read.

### Admin (`/admin`)

- **Overview:** sales, orders to dispatch, Glam List subscribers (CSV export), recent orders, low stock.
- **Orders:** move each order through *Start packing → Dispatched → Delivered*, with a pre-written WhatsApp message at each step. A *Send thank-you brief* button sends the client the order brief.
- **Products:**
  - one row per **shade**, each with its swatch colour, stock, SKU and an optional price
  - a Lip profile (finish, coverage, wear time, benefit tags, ingredients, how to wear it)
  - *Better together* pairings
  - archive instead of delete
- **Campaigns:** hero copy, image or MP4, start and end times, featured products, countdown and stock nudges.
- **Stories:** photos or short MP4 clips in circles (New batch, Bestsellers, Featured, Promo…), each with an optional caption, a button to a product or page, how long it shows and a take-down date.
- **Lookbooks:** a lip close-up with hotspots for each product. Not shown on the homepage for now.
- **Reviews:** customer's skin tone and how the shade compared with the photos.
- **Settings:**
  - **delivery zones**: add, remove, reorder and edit fees
  - same-day cut-off, low-stock level
  - announcement bar, pick-up point address and hours, Instagram

---

## 5. Replace before launch

- **Photography.** Products, looks and campaigns use temporary illustrated images from `public/demo/`, which are made by `node scripts/make-demo-images.mjs` and marked "DEMO IMAGE". Upload real product photos and swatches in Admin › Products, Campaigns and Lookbooks.
- **Delivery zones.** The zones and fees come from the delivery sheet, which was cut off after Zone D. Add Zones F–I (and any others) in Admin › Settings. The **Countrywide courier** fee of KSh 400 is a placeholder.
- **Pick-up point.** Set your address and opening hours in Admin › Settings.
- **Products, shade names, swatch colours and prices.** These are seed examples.
- **Sample reviews.** `npm run db:seed` adds four sample reviews so the layout can be checked. Delete them in Admin › Reviews before launch. Production builds (`SEED_IF_EMPTY=1`) never add them.
- The Instagram handle. `NEXT_PUBLIC_WHATSAPP` is set to 254708995921, which is also the fallback in `src/lib/whatsapp-number.ts`.
- **Stories.** Post real clips and photos in Admin › Stories. `npm run db:seed` adds six demo stories.

---

## 6. Project layout

```
src/
  app/(store)/        storefront pages (home, shop, product, lip-match, checkout…)
  app/admin/          login, server actions, (panel)/ admin pages
  app/api/            orders, M-Pesa callback, subscribe, products
  app/media/[file]    serves admin uploads
  components/store/   storefront UI (BuyBox, LipMatch, LipProfile, ProductCard…)
  components/admin/   admin UI
  components/motion/  cursor, magnetic, reveal
  db/                 Drizzle schema, client, seed
  lib/                queries, shade maths, M-Pesa, auth, settings, formatting
  store/              bag, wishlist and toast state (zustand)
scripts/make-logo.mjs turns the logo JPEG into light/dark PNGs
```
