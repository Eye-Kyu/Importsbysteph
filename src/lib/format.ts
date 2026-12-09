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

/** Answers to “Where did you hear about us?”, at checkout and on walk-in sales. */
export const HEARD_FROM = [
  'Instagram',
  'TikTok',
  'Word of mouth / a friend',
  'Internet search (Google)',
  'Facebook',
  'Walked past / saw the shop',
] as const
export const HEARD_OTHER = 'Other'

/** Category types, as the admin sees them. Keys match CATEGORY_TYPES in the schema. */
export const CATEGORY_TYPE_LABEL: Record<string, string> = {
  colour: 'Lip colour: lipstick, gloss, oil (used by Lip Match)',
  liner: 'Lip liner (paired by Lip Match)',
  care: 'Lip care (not in Lip Match)',
  bundle: 'Bundle / set (shown in “Better together”)',
  other: 'Other: face, eyes, tools… (not in Lip Match)',
}
