/**
 * Shade maths for Lip Match. Works only from a shade's swatch hex, so the owner
 * never has to tag shades by hand: add a shade in the admin with the right
 * swatch colour and the quiz can recommend it.
 */
export type Family = 'nude' | 'pink' | 'red' | 'berry' | 'brown'
export type Depth = 'fair' | 'medium' | 'deep'
export type FinishPick = 'matte' | 'glossy' | 'satin'

export function hsl(hex: string) {
  const m = hex.replace('#', '').match(/.{2}/g)
  if (!m || m.length < 3) return { h: 0, s: 0, l: 0.5 }
  const [r, g, b] = m.slice(0, 3).map((x) => parseInt(x, 16) / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  h *= 60
  return { h, s, l }
}

export function familyOf(hex: string): Family {
  const { h, s, l } = hsl(hex)
  const warm = h >= 8 && h < 45
  if (warm && s < 0.6) return l >= 0.5 ? 'nude' : 'brown'
  if (warm) return l >= 0.55 ? 'nude' : 'brown'
  const redHue = h < 8 || h >= 352
  if (redHue && s >= 0.45 && l < 0.6) return 'red'
  if (h >= 285 && h < 352 && l < 0.42) return 'berry'
  if (redHue && l < 0.3) return 'berry'
  return 'pink'
}

/** Which shade families suit each answer pair. First is the best fit. */
export function wantedFamilies(vibe: 'natural' | 'soft' | 'bold', depth: Depth): Family[] {
  if (vibe === 'natural') return depth === 'deep' ? ['brown', 'nude'] : ['nude', 'pink']
  if (vibe === 'soft') return depth === 'deep' ? ['berry', 'pink'] : ['pink', 'nude']
  return depth === 'deep' ? ['berry', 'red'] : ['red', 'berry']
}

const TARGET_L: Record<Depth, number> = { fair: 0.62, medium: 0.48, deep: 0.34 }

export function finishMatches(pick: FinishPick, finish: string | null) {
  if (!finish) return false
  if (pick === 'matte') return finish === 'matte'
  if (pick === 'glossy') return finish === 'gloss' || finish === 'shimmer'
  return finish === 'satin' || finish === 'sheer'
}

/** Higher is better. In-stock shades only; returns -Infinity otherwise. */
export function scoreShade(opts: { hex: string; stock: number; finish: string | null; families: Family[]; depth: Depth; finishPick: FinishPick }) {
  if (opts.stock <= 0) return -Infinity
  const fam = familyOf(opts.hex)
  const famScore = fam === opts.families[0] ? 4 : opts.families.includes(fam) ? 2 : 0
  const finScore = finishMatches(opts.finishPick, opts.finish) ? 3 : 0
  const depthScore = 1.5 * (1 - Math.min(1, Math.abs(hsl(opts.hex).l - TARGET_L[opts.depth]) * 3))
  return famScore + finScore + depthScore
}

/** The closest shade by colour distance — used to pair a liner with a lip colour. */
export function closest<T extends { colourHex: string }>(hex: string, list: T[]): T | undefined {
  const a = hsl(hex)
  let best: T | undefined
  let bestD = Infinity
  for (const x of list) {
    const b = hsl(x.colourHex)
    const dh = Math.min(Math.abs(a.h - b.h), 360 - Math.abs(a.h - b.h)) / 180
    const d = dh * dh + (a.l - b.l) ** 2 * 4 + (a.s - b.s) ** 2
    if (d < bestD) {
      bestD = d
      best = x
    }
  }
  return best
}
