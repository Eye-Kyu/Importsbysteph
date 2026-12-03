import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads')
const TYPES: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif', mp4: 'video/mp4' }

/** Serves images the owner uploads in the admin (stored outside /public so they work after a build). */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  if (!/^[\w-]+\.(jpg|png|webp|avif|mp4)$/.test(file)) return new Response('Not found', { status: 404 })
  const full = path.join(UPLOAD_DIR, file)
  try {
    await stat(full)
    const buf = await readFile(full)
    return new Response(new Uint8Array(buf), {
      headers: { 'Content-Type': TYPES[file.split('.').pop()!], 'Cache-Control': 'public, max-age=31536000, immutable' },
    })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}
