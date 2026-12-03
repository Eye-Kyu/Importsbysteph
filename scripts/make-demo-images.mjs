// Generates TEMPORARY illustrated product, look and campaign images so the store
// can be reviewed with real-looking imagery before the photo shoot.
//   node scripts/make-demo-images.mjs
// Writes JPEGs to public/demo/. The seeds point at them; replace them with real
// photos in the admin (any uploaded photo or URL overrides these paths).
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

const W = 1200
const H = 1500
const OUT = 'public/demo'
const FONT = "Georgia, 'Times New Roman', serif"
const SANS = "'Segoe UI', Arial, sans-serif"
const LILAC = '#E2A9F1'
const INK = '#141014'

/* ── Catalogue (mirrors src/db/seed.ts) ───────────────────────────── */
const P = [
  ['velvet-kiss-matte-lipstick', 'Velvet Kiss', 'tube', [['Nairobi Nude', '#B9806A'], ['Cocoa Kiss', '#7A4A3A'], ['Rosewood', '#A35A62'], ['Cherry Pop', '#B3122E'], ['Berry Night', '#6B1F3E'], ['Espresso', '#4A2A22']]],
  ['satin-crush-lipstick', 'Satin Crush', 'bullet', [['Honey Bare', '#C48A6E'], ['Pink Champagne', '#D88A9C'], ['Mocha Mood', '#8A5040'], ['Ruby Rush', '#9E1B32']]],
  ['glass-glaze-gloss', 'Glass Glaze', 'gloss', [['Crystal Clear', '#F3E6EE'], ['Toffee Glaze', '#C08A6C'], ['Pink Sugar', '#E59AB4'], ['Brown Sugar', '#8E5A44'], ['Juicy Berry', '#7E2448']]],
  ['lilac-shimmer-gloss', 'Lilac Shimmer', 'gloss', [['Lilac Dream', '#D7A2EA'], ['Rose Gold', '#D9928A'], ['Bronze Babe', '#9C6A48']], true],
  ['define-me-lip-liner', 'Define Me', 'pencil', [['Nude Liner', '#A8735E'], ['Cinnamon', '#8A4E38'], ['Chocolate', '#5A3326'], ['Mauve', '#9A5A6E'], ['Classic Red', '#A3172C'], ['Plum', '#5E1E3A']]],
  ['cherry-drip-lip-oil', 'Cherry Drip', 'oil', [['Clear Cherry', '#F2D6DC'], ['Pink Drip', '#E08AA6'], ['Cherry Red', '#C1243A'], ['Cocoa Drip', '#8A5244']]],
  ['sugar-glow-lip-scrub', 'Sugar Glow', 'jar', [['Vanilla', '#E9D3B8']]],
  ['overnight-lip-mask', 'Overnight Mask', 'jar', [['Berry', '#C46A8C'], ['Lilac', '#D9B2EA']]],
  ['tinted-lip-balm', 'Tinted Balm', 'balm', [['Bare', '#D9A88E'], ['Rosy', '#D5808E']]],
  ['liner-gloss-duo', 'Liner + Gloss', 'duo', [['Nude + Toffee', '#A8735E', '#C08A6C'], ['Chocolate + Clear', '#5A3326', '#F3E6EE'], ['Mauve + Pink Sugar', '#9A5A6E', '#E59AB4']]],
  ['the-glam-trio', 'The Glam Trio', 'trio', [['The Nude Edit', '#B9806A'], ['The Red Edit', '#B3122E'], ['The Berry Edit', '#6B1F3E']]],
  ['gloss-party-set', 'Gloss Party', 'party', [['Crystal Clear', '#F3E6EE'], ['Toffee Glaze', '#C08A6C'], ['Pink Sugar', '#E59AB4'], ['Juicy Berry', '#7E2448']]],
]

/* ── Colour helpers ───────────────────────────────────────────────── */
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const toHex = (rgb) => '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
const mix = (a, b, t) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t))
const light = (c, t) => mix(c, '#ffffff', t)
const dark = (c, t) => mix(c, '#000000', t)
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

/* ── Product drawings. Each is centred on x, sits on baseline y, scaled by s ── */
let uid = 0
const defs = []
function grad(stops, x2 = 1, y2 = 0) {
  const id = 'g' + uid++
  defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`)
  return `url(#${id})`
}
const shadow = (x, y, w) => `<ellipse cx="${x}" cy="${y + 6}" rx="${w}" ry="${w * 0.13}" fill="${INK}" opacity="0.22" filter="url(#blur)"/>`
const glassBody = (c) => grad([[0, dark(c, 0.25)], [0.18, light(c, 0.35)], [0.32, c], [0.75, c], [1, dark(c, 0.35)]])
const capFill = () => grad([[0, '#000'], [0.25, '#3a3238'], [0.5, '#1a161a'], [1, '#000']])
const word = (x, y, size, color, rot = 0) =>
  `<text x="${x}" y="${y}" font-family="${SANS}" font-size="${size}" letter-spacing="${size * 0.25}" fill="${color}" text-anchor="middle" ${rot ? `transform="rotate(${rot} ${x} ${y})"` : ''}>IMPORTS BY STEPH</text>`

function tube(x, y, s, c, { cap = true, oil = false } = {}) {
  const w = 150 * s, bh = 470 * s, ch = 360 * s
  const top = y - bh
  let g = shadow(x, y, w * 0.9)
  g += `<rect x="${x - w / 2}" y="${top}" width="${w}" height="${bh}" rx="${26 * s}" fill="${glassBody(c)}"/>`
  g += `<rect x="${x - w / 2 + 16 * s}" y="${top + 24 * s}" width="${10 * s}" height="${bh - 60 * s}" rx="${5 * s}" fill="#fff" opacity="0.45"/>`
  if (oil) g += `<circle cx="${x + 20 * s}" cy="${top + bh * 0.4}" r="${14 * s}" fill="#fff" opacity="0.3"/><circle cx="${x - 10 * s}" cy="${top + bh * 0.62}" r="${8 * s}" fill="#fff" opacity="0.3"/>`
  g += word(x + 6 * s, top + bh * 0.55, 15 * s, contrast(c), -90)
  if (cap) {
    g += `<rect x="${x - w * 0.42}" y="${top - ch}" width="${w * 0.84}" height="${ch + 4 * s}" rx="${18 * s}" fill="${capFill()}"/>`
    g += `<rect x="${x - w * 0.42}" y="${top - 26 * s}" width="${w * 0.84}" height="${12 * s}" fill="${LILAC}"/>`
    g += `<rect x="${x - w * 0.3}" y="${top - ch + 20 * s}" width="${8 * s}" height="${ch - 70 * s}" rx="${4 * s}" fill="#fff" opacity="0.18"/>`
  }
  return g
}
function bullet(x, y, s, c) {
  const w = 160 * s
  let g = shadow(x, y, w * 0.85)
  g += `<rect x="${x - w / 2}" y="${y - 300 * s}" width="${w}" height="${300 * s}" rx="${10 * s}" fill="${capFill()}"/>`
  g += word(x, y - 40 * s, 12 * s, LILAC)
  g += `<rect x="${x - w * 0.44}" y="${y - 420 * s}" width="${w * 0.88}" height="${124 * s}" fill="${grad([[0, '#8a6f8f'], [0.3, '#f3dcf8'], [0.55, LILAC], [1, '#6d5272']])}"/>`
  const bw = w * 0.7, bx = x - bw / 2, bt = y - 420 * s
  g += `<path d="M${bx} ${bt} L${bx} ${bt - 170 * s} Q${bx} ${bt - 200 * s} ${bx + 20 * s} ${bt - 215 * s} L${bx + bw} ${bt - 300 * s} L${bx + bw} ${bt} Z" fill="${glassBody(c)}"/>`
  g += `<rect x="${bx + 14 * s}" y="${bt - 190 * s}" width="${9 * s}" height="${170 * s}" rx="${4 * s}" fill="#fff" opacity="0.35"/>`
  return g
}
function pencil(x, y, s, c, rot = -8) {
  const w = 46 * s, h = 860 * s
  let g = shadow(x, y, 70 * s)
  g += `<g transform="rotate(${rot} ${x} ${y})">`
  g += `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h * 0.86}" rx="${6 * s}" fill="${capFill()}"/>`
  g += `<rect x="${x - w / 2}" y="${y - h + 40 * s}" width="${w}" height="${16 * s}" fill="${c}"/>`
  g += word(x, y - h * 0.5, 11 * s, LILAC, -90)
  g += `<path d="M${x - w / 2} ${y - h * 0.14} L${x + w / 2} ${y - h * 0.14} L${x + w * 0.18} ${y - 20 * s} L${x - w * 0.18} ${y - 20 * s} Z" fill="#d8b89a"/>`
  g += `<path d="M${x - w * 0.18} ${y - 20 * s} L${x + w * 0.18} ${y - 20 * s} L${x} ${y + 26 * s} Z" fill="${c}"/>`
  g += `</g>`
  return g
}
function jar(x, y, s, c, open = false) {
  const w = 420 * s
  let g = shadow(x, y, w * 0.6)
  g += `<rect x="${x - w / 2}" y="${y - 230 * s}" width="${w}" height="${230 * s}" rx="${34 * s}" fill="${glassBody(light(c, 0.15))}"/>`
  g += `<rect x="${x - w / 2 + 26 * s}" y="${y - 200 * s}" width="${14 * s}" height="${160 * s}" rx="${7 * s}" fill="#fff" opacity="0.4"/>`
  g += word(x, y - 100 * s, 16 * s, contrast(c))
  if (open) {
    g += `<ellipse cx="${x}" cy="${y - 228 * s}" rx="${w / 2 - 6 * s}" ry="${42 * s}" fill="${c}"/><ellipse cx="${x - 40 * s}" cy="${y - 236 * s}" rx="${90 * s}" ry="${14 * s}" fill="#fff" opacity="0.35"/>`
  } else {
    g += `<rect x="${x - w / 2 - 8 * s}" y="${y - 350 * s}" width="${w + 16 * s}" height="${128 * s}" rx="${24 * s}" fill="${capFill()}"/>`
    g += `<rect x="${x - w / 2 - 8 * s}" y="${y - 240 * s}" width="${w + 16 * s}" height="${10 * s}" fill="${LILAC}"/>`
  }
  return g
}
function balm(x, y, s, c) {
  const w = 120 * s
  let g = shadow(x, y, w * 0.9)
  g += `<rect x="${x - w / 2}" y="${y - 520 * s}" width="${w}" height="${520 * s}" rx="${22 * s}" fill="${grad([[0, dark(c, 0.2)], [0.25, light(c, 0.3)], [0.5, c], [1, dark(c, 0.3)]])}"/>`
  g += `<rect x="${x - w / 2}" y="${y - 520 * s}" width="${w}" height="${200 * s}" rx="${22 * s}" fill="${capFill()}"/>`
  g += `<rect x="${x - w / 2}" y="${y - 330 * s}" width="${w}" height="${10 * s}" fill="${LILAC}"/>`
  g += word(x + 5 * s, y - 160 * s, 13 * s, contrast(c), -90)
  g += `<text x="${x}" y="${y - 40 * s}" font-family="${SANS}" font-size="${20 * s}" font-weight="700" fill="${contrast(c)}" text-anchor="middle">SPF 15</text>`
  return g
}
function giftBox(x, y, s) {
  const w = 620 * s, h = 300 * s
  let g = shadow(x, y, w * 0.55)
  g += `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" rx="${8 * s}" fill="${grad([[0, '#c98fdc'], [0.5, LILAC], [1, '#b47ac9']])}"/>`
  g += `<rect x="${x - 22 * s}" y="${y - h}" width="${44 * s}" height="${h}" fill="${INK}"/>`
  g += `<rect x="${x - w / 2}" y="${y - h * 0.55}" width="${w}" height="${30 * s}" fill="${INK}"/>`
  g += `<text x="${x + w * 0.26}" y="${y - h * 0.22}" font-family="${FONT}" font-size="${34 * s}" font-style="italic" fill="${INK}" text-anchor="middle">Glam</text>`
  return g
}
function contrast(c) {
  const [r, g, b] = hex(c)
  return 0.299 * r + 0.587 * g + 0.114 * b > 160 ? INK : '#ffffff'
}
function item(kind, x, y, s, shade) {
  const c = shade?.[1]
  switch (kind) {
    case 'tube': return tube(x, y, s, c)
    case 'gloss': return tube(x, y, s, c)
    case 'oil': return tube(x, y, s, c, { oil: true })
    case 'bullet': return bullet(x, y, s, c)
    case 'pencil': return pencil(x, y, s, c)
    case 'jar': return jar(x, y, s, c)
    case 'balm': return balm(x, y, s, c)
    case 'duo': return pencil(x - 70 * s, y, s, shade[1], -12) + tube(x + 60 * s, y, s * 0.95, shade[2])
    case 'trio': return pencil(x - 130 * s, y, s * 0.95, shade[1], -14) + tube(x, y, s, shade[1]) + tube(x + 130 * s, y, s * 0.9, '#F3E6EE')
    case 'party': return [0, 1, 2, 3].map((i) => tube(x + (i - 1.5) * 120 * s, y, s * 0.7, P[11][3][i][1])).join('')
  }
}

/* ── Scenes ───────────────────────────────────────────────────────── */
function scene(body, { bg = LILAC, w = W, h = H, tint } = {}) {
  const b1 = light(tint ? mix(bg, tint, 0.18) : bg, 0.55)
  const b2 = tint ? mix(bg, tint, 0.3) : bg
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <radialGradient id="bg" cx="0.35" cy="0.25" r="1"><stop offset="0" stop-color="${b1}"/><stop offset="0.65" stop-color="${b2}"/><stop offset="1" stop-color="${dark(b2, 0.12)}"/></radialGradient>
    <filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.5"/></filter>
    ${defs.splice(0).join('\n')}
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <rect x="0" y="${h * 0.78}" width="${w}" height="${h * 0.22}" fill="#fff" opacity="0.18"/>
  ${body}
  <text x="${w - 40}" y="${h - 36}" font-family="${SANS}" font-size="18" letter-spacing="4" fill="${INK}" opacity="0.35" text-anchor="end">DEMO IMAGE</text>
</svg>`
  return sharp(Buffer.from(svg)).jpeg({ quality: 86, mozjpeg: true })
}

// Shot 1: hero packshot, the first shade, with a big soft colour disc behind it.
function packshot([, label, kind, shades, shimmer]) {
  const c = shades[0][kind === 'duo' ? 2 : 1]
  defs.length = 0
  const disc = `<circle cx="600" cy="640" r="380" fill="${light(c, 0.35)}" opacity="0.55"/>`
  const sparkle = shimmer ? Array.from({ length: 40 }, (_, i) => `<circle cx="${250 + ((i * 197) % 700)}" cy="${300 + ((i * 131) % 700)}" r="${2 + (i % 4)}" fill="#fff" opacity="0.7"/>`).join('') : ''
  let product
  if (kind === 'trio' || kind === 'party') product = giftBox(600, 1180, 1) + item(kind, 600, 880, 0.75, shades[0])
  else if (kind === 'jar') product = jar(470, 1180, 1, c) + jar(790, 1180, 0.8, c, true)
  else product = item(kind, 600, 1180, kind === 'pencil' ? 1.05 : 1.1, shades[0])
  const caption = `<text x="80" y="140" font-family="${FONT}" font-size="64" font-style="italic" fill="${INK}">${esc(label)}</text>
  <text x="82" y="190" font-family="${SANS}" font-size="22" letter-spacing="5" fill="${INK}" opacity="0.6">${esc(shades[0][0].toUpperCase())}</text>`
  return scene(disc + sparkle + product + caption, { tint: c })
}

// Shot 2: every shade swatched on light, medium and deep skin.
const SKIN = [['Light', '#EBC7AB'], ['Medium', '#B98260'], ['Deep', '#6A4230']]
function swatches([, label, kind, shades]) {
  defs.length = 0
  const rows = shades.length
  const top = 230, rowH = Math.min(190, (H - top - 120) / rows)
  let g = `<text x="80" y="120" font-family="${FONT}" font-size="54" font-style="italic" fill="${INK}">${esc(label)} swatches</text>
  <text x="82" y="165" font-family="${SANS}" font-size="20" letter-spacing="4" fill="${INK}" opacity="0.6">ON LIGHT · MEDIUM · DEEP SKIN, NATURAL LIGHT</text>`
  SKIN.forEach(([name, skin], i) => {
    const x = 400 + i * 270
    g += `<rect x="${x}" y="${top - 20}" width="230" height="${rows * rowH + 20}" rx="115" fill="${skin}"/>`
    g += `<text x="${x + 115}" y="${top + rows * rowH + 40}" font-family="${SANS}" font-size="18" letter-spacing="3" fill="${INK}" opacity="0.6" text-anchor="middle">${name.toUpperCase()}</text>`
  })
  shades.forEach((sh, r) => {
    const y = top + r * rowH + rowH / 2
    const c = kind === 'duo' ? sh[1] : sh[1]
    g += `<text x="80" y="${y + 8}" font-family="${SANS}" font-size="24" fill="${INK}">${esc(sh[0])}</text>`
    SKIN.forEach(([, skin], i) => {
      const x = 400 + i * 270
      const sheer = ['gloss', 'oil', 'balm', 'jar', 'party'].includes(kind) ? 0.72 : 0.95
      const col = mix(c, skin, kind === 'oil' || kind === 'balm' ? 0.35 : 0.08)
      const sw = Math.min(46, rowH * 0.3)
      g += `<path d="M${x + 40} ${y + 6} C ${x + 80} ${y - sw} ${x + 150} ${y + sw * 0.6} ${x + 190} ${y - 6}" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" fill="none" opacity="${sheer}" filter="url(#soft)"/>`
      if (sheer < 0.9) g += `<path d="M${x + 70} ${y - 8} C ${x + 100} ${y - 22} ${x + 130} ${y - 6} ${x + 160} ${y - 14}" stroke="#fff" stroke-width="${sw * 0.18}" stroke-linecap="round" fill="none" opacity="0.55"/>`
      if (kind === 'duo') g += `<path d="M${x + 40} ${y + 6} C ${x + 80} ${y - sw} ${x + 150} ${y + sw * 0.6} ${x + 190} ${y - 6}" stroke="${sh[2]}" stroke-width="${sw * 0.5}" stroke-linecap="round" fill="none" opacity="0.6"/>`
    })
  })
  return scene(g, { bg: '#F4ECF6' })
}

// Shot 3: the shade lineup (or an open texture shot for single-shade products).
function lineup([, label, kind, shades]) {
  defs.length = 0
  let g = `<text x="80" y="120" font-family="${FONT}" font-size="54" font-style="italic" fill="${INK}">${shades.length > 1 ? `All ${shades.length} shades` : 'The texture'}</text>`
  if (shades.length === 1 || kind === 'party') {
    const c = shades[0][1]
    g += `<path d="M260 900 C 300 620 620 560 820 640 C 1010 720 980 980 760 1040 C 560 1100 230 1120 260 900 Z" fill="${c}"/>`
    g += `<path d="M380 760 C 460 690 600 670 700 700" stroke="#fff" stroke-width="22" stroke-linecap="round" fill="none" opacity="0.5"/>`
    if (kind === 'jar') g += Array.from({ length: 160 }, (_, i) => `<circle cx="${300 + ((i * 277) % 640)}" cy="${640 + ((i * 113) % 420)}" r="${2 + (i % 3)}" fill="${dark(c, 0.25)}" opacity="0.6"/>`).join('')
    if (kind === 'party') g = `<text x="80" y="120" font-family="${FONT}" font-size="54" font-style="italic" fill="${INK}">Four minis, one box</text>` + giftBox(600, 1240, 1.2) + item('party', 600, 860, 1.1, shades[0])
    return scene(g, { tint: c })
  }
  const n = shades.length
  const s = Math.min(1, 3.4 / n) * (kind === 'pencil' ? 0.95 : 0.9)
  const gap = (W - 160) / n
  shades.forEach((sh, i) => {
    const x = 80 + gap * (i + 0.5)
    g += item(kind, x, 1180, s, sh)
    g += `<text x="${x}" y="1290" font-family="${SANS}" font-size="${n > 4 ? 19 : 22}" fill="${INK}" text-anchor="middle">${esc(sh[0])}</text>`
  })
  return scene(g, {})
}

/* ── Looks: stylised lip close-ups (hotspots sit at ~30–70 % x, 52–68 % y) ── */
function lips({ liner, colour, gloss, skin = '#9A6347', name }) {
  defs.length = 0
  const cx = 600, cy = 900
  const upper = `M${cx - 360} ${cy} C ${cx - 250} ${cy - 90} ${cx - 140} ${cy - 160} ${cx - 50} ${cy - 120} Q ${cx} ${cy - 100} ${cx + 50} ${cy - 120} C ${cx + 140} ${cy - 160} ${cx + 250} ${cy - 90} ${cx + 360} ${cy} C ${cx + 200} ${cy - 20} ${cx - 200} ${cy - 20} ${cx - 360} ${cy} Z`
  const lower = `M${cx - 360} ${cy} C ${cx - 200} ${cy + 10} ${cx + 200} ${cy + 10} ${cx + 360} ${cy} C ${cx + 260} ${cy + 150} ${cx + 120} ${cy + 190} ${cx} ${cy + 190} C ${cx - 120} ${cy + 190} ${cx - 260} ${cy + 150} ${cx - 360} ${cy} Z`
  const fill = grad([[0, dark(colour, 0.25)], [0.5, colour], [1, dark(colour, 0.25)]])
  let g = `<rect width="${W}" height="${H}" fill="${grad([[0, light(skin, 0.15)], [1, dark(skin, 0.15)]], 0, 1)}"/>`
  g += `<path d="${upper}" fill="${fill}" stroke="${liner}" stroke-width="16" stroke-linejoin="round"/>`
  g += `<path d="${lower}" fill="${fill}" stroke="${liner}" stroke-width="16" stroke-linejoin="round"/>`
  g += `<path d="M${cx - 340} ${cy} C ${cx - 200} ${cy + 6} ${cx + 200} ${cy + 6} ${cx + 340} ${cy}" stroke="${dark(colour, 0.55)}" stroke-width="10" fill="none"/>`
  g += `<ellipse cx="${cx + 30}" cy="${cy + 90}" rx="120" ry="34" fill="${gloss}" opacity="0.55" filter="url(#soft)"/>`
  g += `<ellipse cx="${cx + 10}" cy="${cy + 80}" rx="60" ry="12" fill="#fff" opacity="0.75" filter="url(#soft)"/>`
  g += `<ellipse cx="${cx - 140}" cy="${cy - 70}" rx="40" ry="8" fill="#fff" opacity="0.4" filter="url(#soft)"/>`
  g += `<text x="80" y="140" font-family="${FONT}" font-size="64" font-style="italic" fill="#fff">${esc(name)}</text>`
  return scene(g, {})
}

/* ── Campaign heroes: featured products arranged on a lilac set ── */
function hero(title, items, tint) {
  defs.length = 0
  const w = 1600, h = 1300
  let g = `<circle cx="${w / 2}" cy="${h * 0.55}" r="${h * 0.42}" fill="#fff" opacity="0.3"/>`
  g += `<circle cx="${w / 2}" cy="${h * 0.55}" r="${h * 0.3}" fill="${light(tint, 0.3)}" opacity="0.6"/>`
  const gap = 1000 / items.length
  items.forEach(([kind, shade, s = 1], i) => (g += item(kind, 300 + gap * (i + 0.5), h * 0.86, s, shade)))
  g += `<text x="${w / 2}" y="160" font-family="${FONT}" font-size="76" font-style="italic" fill="${INK}" text-anchor="middle">${esc(title)}</text>`
  return scene(g, { w, h, tint })
}

/* ── Write everything ─────────────────────────────────────────────── */
await mkdir(`${OUT}/products`, { recursive: true })
await mkdir(`${OUT}/looks`, { recursive: true })
await mkdir(`${OUT}/campaigns`, { recursive: true })
for (const p of P) {
  await packshot(p).toFile(`${OUT}/products/${p[0]}-1.jpg`)
  await swatches(p).toFile(`${OUT}/products/${p[0]}-2.jpg`)
  await lineup(p).toFile(`${OUT}/products/${p[0]}-3.jpg`)
}
const by = Object.fromEntries(P.map((p) => [p[0], p]))
await lips({ liner: '#5A3326', colour: '#B9806A', gloss: '#F3E6EE', skin: '#8E5A40', name: 'Soft glam' }).toFile(`${OUT}/looks/soft-glam-lip.jpg`)
await lips({ liner: '#A3172C', colour: '#B3122E', gloss: '#D7A2EA', skin: '#6A4230', name: 'Red carpet' }).toFile(`${OUT}/looks/red-carpet-lip.jpg`)
await hero('The Lilac Drop', [['gloss', by['lilac-shimmer-gloss'][3][0]], ['tube', by['velvet-kiss-matte-lipstick'][3][0], 1.05], ['oil', by['cherry-drip-lip-oil'][3][2]], ['pencil', by['define-me-lip-liner'][3][2]]], LILAC).toFile(`${OUT}/campaigns/lilac-drop.jpg`)
await hero('The Red Edit', [['pencil', by['define-me-lip-liner'][3][4]], ['tube', by['velvet-kiss-matte-lipstick'][3][3], 1.05], ['bullet', by['satin-crush-lipstick'][3][3]]], '#B3122E').toFile(`${OUT}/campaigns/red-edit.jpg`)
await hero('Gloss for every lecture', [['gloss', by['glass-glaze-gloss'][3][0]], ['gloss', by['glass-glaze-gloss'][3][1]], ['gloss', by['glass-glaze-gloss'][3][2]], ['gloss', by['glass-glaze-gloss'][3][4]]], '#E59AB4').toFile(`${OUT}/campaigns/back-to-school.jpg`)
await hero('Lip Care Week', [['jar', by['sugar-glow-lip-scrub'][3][0], 0.6], ['balm', by['tinted-lip-balm'][3][1]], ['jar', by['overnight-lip-mask'][3][0], 0.6]], '#D9B2EA').toFile(`${OUT}/campaigns/lip-care.jpg`)
console.log(`Wrote ${P.length * 3} product, 2 look and 4 campaign images to ${OUT}/`)
