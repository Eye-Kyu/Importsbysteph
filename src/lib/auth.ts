import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { SignJWT, jwtVerify } from 'jose'

const COOKIE = 'ibs_admin'
const MAX_AGE = 60 * 60 * 12 // 12 hours

function secret() {
  const s = process.env.AUTH_SECRET
  if (!s || s.length < 16) throw new Error('AUTH_SECRET must be set (at least 16 characters)')
  return new TextEncoder().encode(s)
}

export type AdminSession = { id: string; email: string; name: string }

export async function createSession(user: AdminSession) {
  const token = await new SignJWT({ email: user.email, name: user.name })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret())
  const jar = await cookies()
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE,
  })
}

export async function destroySession() {
  const jar = await cookies()
  jar.delete(COOKIE)
}

export async function getSession(): Promise<AdminSession | null> {
  const jar = await cookies()
  const token = jar.get(COOKIE)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secret())
    return { id: payload.sub as string, email: payload.email as string, name: payload.name as string }
  } catch {
    return null
  }
}

/** Use at the top of every admin page and server action. */
export async function requireAdmin() {
  const s = await getSession()
  if (!s) redirect('/admin/login')
  return s
}
