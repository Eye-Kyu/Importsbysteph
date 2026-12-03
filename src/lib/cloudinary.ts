import 'server-only'
import { createHash } from 'node:crypto'

/**
 * Admin photo and video uploads go to Cloudinary when CLOUDINARY_URL is set
 * (cloudinary://<api_key>:<api_secret>@<cloud_name>, from Cloudinary › Settings › API Keys).
 * Needed on Vercel, where the server's disk is wiped on every deploy.
 * Without it, uploads are saved to ./uploads as before.
 */
export function cloudinaryConfig() {
  const raw = process.env.CLOUDINARY_URL
  if (!raw) return null
  try {
    const u = new URL(raw)
    if (u.protocol !== 'cloudinary:' || !u.username || !u.password || !u.hostname) return null
    return { key: decodeURIComponent(u.username), secret: decodeURIComponent(u.password), cloud: u.hostname }
  } catch {
    return null
  }
}

const FOLDER = process.env.CLOUDINARY_FOLDER || 'imports-by-steph'

/** Signed upload straight to Cloudinary's REST API. Returns the HTTPS URL of the stored file. */
export async function uploadToCloudinary(file: File): Promise<string> {
  const c = cloudinaryConfig()
  if (!c) throw new Error('Cloudinary is not configured')
  const kind = file.type.startsWith('video/') ? 'video' : 'image'
  const timestamp = Math.floor(Date.now() / 1000)
  // Cloudinary signs the alphabetically sorted params (excluding file, api_key, resource_type) + secret.
  const params: Record<string, string | number> = { folder: FOLDER, timestamp }
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&')
  const signature = createHash('sha1').update(toSign + c.secret).digest('hex')

  const body = new FormData()
  body.append('file', file)
  body.append('api_key', c.key)
  body.append('timestamp', String(timestamp))
  body.append('folder', FOLDER)
  body.append('signature', signature)

  const res = await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/${kind}/upload`, { method: 'POST', body })
  const j = (await res.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } }
  if (!res.ok || !j.secure_url) throw new Error(j.error?.message ?? `Cloudinary upload failed (${res.status})`)
  return j.secure_url
}
