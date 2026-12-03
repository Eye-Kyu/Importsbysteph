// One-off: turns the black-background logo JPEG into transparent PNGs.
//   node scripts/make-logo.mjs
// Writes public/brand/logo-lilac.png (dark mode) and public/brand/logo-ink.png
// (light mode). The favicon is hand-drawn in src/app/icon.svg.
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

const SRC = 'public/imports bysteph.jpeg'
const LILAC = [0xc8, 0x6f, 0xe6] // the logo's own lilac, a touch deeper than #E2A9F1 so it reads on white too

async function cutout(input, rgb) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const out = Buffer.alloc(info.width * info.height * 4)
  for (let i = 0; i < info.width * info.height; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2]
    // Lilac strokes on black: the brightest channel is the stroke's coverage.
    const a = Math.max(r, g, b)
    const alpha = a < 40 ? 0 : Math.min(255, Math.round(((a - 40) / (200 - 40)) * 255))
    out[i * 4] = rgb[0]
    out[i * 4 + 1] = rgb[1]
    out[i * 4 + 2] = rgb[2]
    out[i * 4 + 3] = alpha
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).png()
}

await mkdir('public/brand', { recursive: true })
// Crop roughly to the artwork first (the source is a 1600 px square with lots of black)
const art = await sharp(SRC).extract({ left: 230, top: 560, width: 1000, height: 490 }).toBuffer()

for (const [name, rgb] of [['logo-lilac', LILAC], ['logo-ink', [0x0a, 0x0a, 0x0a]]]) {
  const png = await (await cutout(art, rgb)).toBuffer()
  const meta = await sharp(png).trim({ threshold: 1 }).toFile(`public/brand/${name}.png`)
  console.log(name, meta.width, 'x', meta.height)
}

