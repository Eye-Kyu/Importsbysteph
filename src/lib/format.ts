export const ksh = (n: number) => `KSh ${Math.round(n).toLocaleString('en-KE')}`

/** 0712345678 · +254712345678 · 712345678 → 254712345678 (or null if invalid) */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, '')
  let p = digits
  if (p.startsWith('0')) p = '254' + p.slice(1)
  else if (p.length === 9 && /^[71]/.test(p)) p = '254' + p
  return /^254(7|1)\d{8}$/.test(p) ? p : null
}

export const prettyPhone = (p: string) => (p.startsWith('254') ? '0' + p.slice(3) : p)

export const CATEGORY_LABEL: Record<string, string> = {
  LIPSTICK: 'Lipsticks',
  LIP_GLOSS: 'Lip Gloss',
  LIP_LINER: 'Lip Liners',
  LIP_OIL: 'Lip Oils',
  LIP_CARE: 'Lip Care',
  BUNDLE: 'Bundles',
}

export const CATEGORY_SLUG: Record<string, string> = {
  lipstick: 'LIPSTICK',
  'lip-gloss': 'LIP_GLOSS',
  'lip-liner': 'LIP_LINER',
  'lip-oil': 'LIP_OIL',
  'lip-care': 'LIP_CARE',
  bundles: 'BUNDLE',
}

export const SLUG_OF: Record<string, string> = Object.fromEntries(Object.entries(CATEGORY_SLUG).map(([k, v]) => [v, k]))

export const FINISH_LABEL: Record<string, string> = {
  matte: 'Matte',
  satin: 'Satin',
  gloss: 'High shine',
  shimmer: 'Shimmer',
  sheer: 'Sheer tint',
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
}

/** Uploaded videos: local /media/*.mp4 or Cloudinary …/video/upload/… */
export const isVideoUrl = (u: string) => /\.(mp4|webm|mov)(\?|#|$)/i.test(u) || /\/video\/upload\//.test(u)
