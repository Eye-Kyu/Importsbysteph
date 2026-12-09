// Plain module: the store's main product photo comes from the shades, not a separate cover.
type V = { colour: string; stock: number; sortOrder?: number; image?: string | null }

const ordered = <T extends V>(vs: T[]) => [...vs].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))

/** The shade a product opens on: the first in stock, else the first one. */
export function defaultShade<T extends V>(variants: T[]): T | undefined {
  const vs = ordered(variants)
  return vs.find((v) => v.stock > 0) ?? vs[0]
}

/** Each shade's photo once, in shade order. */
export function shadePhotos(variants: V[]): string[] {
  return [...new Set(ordered(variants).map((v) => v.image).filter((x): x is string => !!x))]
}

/** Main photo: the default shade's photo, else any shade photo, else the first extra photo. */
export function mainImage(p: { images: string[]; variants: V[] }): string | null {
  const d = defaultShade(p.variants)
  return (d?.image || shadePhotos(p.variants)[0] || p.images[0]) ?? null
}

/** Second photo for card hovers: another shade photo, else an extra photo. */
export function secondImage(p: { images: string[]; variants: V[] }): string | null {
  const main = mainImage(p)
  return [...shadePhotos(p.variants), ...p.images].find((u) => u !== main) ?? null
}
