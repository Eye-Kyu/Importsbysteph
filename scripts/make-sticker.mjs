// One-off: draws the WhatsApp stickers sent with order messages.
//   node scripts/make-sticker.mjs
// Writes public/brand/sticker-{thanks,sale}.webp (512×512 WhatsApp sticker, transparent)
// and .png twins (used as the image header on the WhatsApp templates and on the thank-you page).
import sharp from 'sharp'

const LILAC = '#E2A9F1'
const DEEP = '#7E3396'
const INK = '#0A0A0A'

const lips = (x, y, s, fill) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-100 0 C-80 -40 -45 -55 -18 -38 C-8 -32 -3 -30 0 -30 C3 -30 8 -32 18 -38 C45 -55 80 -40 100 0 C70 10 40 8 0 6 C-40 8 -70 10 -100 0 Z" fill="${fill}"/>
    <path d="M-100 0 C-70 10 -40 8 0 6 C40 8 70 10 100 0 C80 45 40 68 0 68 C-40 68 -80 45 -100 0 Z" fill="${fill}" opacity=".88"/>
    <path d="M-100 0 C-70 10 -40 8 0 6 C40 8 70 10 100 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="-30" cy="38" rx="20" ry="7" fill="#fff" opacity=".7"/>
  </g>`

const sparkle = (x, y, r, fill) =>
  `<path transform="translate(${x} ${y})" d="M0 ${-r} C${r * 0.15} ${-r * 0.15} ${r * 0.15} ${-r * 0.15} ${r} 0 C${r * 0.15} ${r * 0.15} ${r * 0.15} ${r * 0.15} 0 ${r} C${-r * 0.15} ${r * 0.15} ${-r * 0.15} ${r * 0.15} ${-r} 0 C${-r * 0.15} ${-r * 0.15} ${-r * 0.15} ${-r * 0.15} 0 ${-r} Z" fill="${fill}"/>`

const heart = (x, y, s, fill) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 12 C-18 -2 -22 -14 -12 -20 C-6 -24 0 -19 0 -14 C0 -19 6 -24 12 -20 C22 -14 18 -2 0 12 Z" fill="${fill}"/>`

function svg({ title, sub }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <filter id="sh" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#000" flood-opacity=".22"/></filter>
  </defs>
  <g filter="url(#sh)">
    <!-- white die-cut edge, like a real sticker -->
    <rect x="22" y="22" width="468" height="468" rx="120" fill="#fff"/>
    <rect x="40" y="40" width="432" height="432" rx="104" fill="${LILAC}"/>
  </g>
  ${sparkle(110, 110, 26, '#fff')}
  ${sparkle(410, 96, 16, '#fff')}
  ${sparkle(410, 410, 20, '#fff')}
  ${heart(256, 438, 1.2, DEEP)}
  ${heart(408, 168, 1.1, '#fff')}
  ${lips(256, 180, 1.1, DEEP)}
  <text x="256" y="335" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-weight="700" font-size="60" fill="${INK}">${title}</text>
  <text x="256" y="385" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="20" letter-spacing="5" fill="${DEEP}">${sub}</text>
</svg>`
}

const STICKERS = {
  thanks: { title: 'Thank you!', sub: 'IMPORTS BY STEPH' },
  sale: { title: 'New sale!', sub: 'KA-CHING · STEPH' },
}

for (const [name, s] of Object.entries(STICKERS)) {
  const img = sharp(Buffer.from(svg(s)))
  await img.clone().webp({ quality: 90 }).toFile(`public/brand/sticker-${name}.webp`)
  await img.clone().png().toFile(`public/brand/sticker-${name}.png`)
  console.log(`public/brand/sticker-${name}.{webp,png}`)
}
