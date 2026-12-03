import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { LoginForm } from './LoginForm'
import { Logo } from '@/components/ui/Logo'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Sign in · Steph Studio', robots: { index: false } }

export default async function Login() {
  if (await getSession()) redirect('/admin')
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="glam-band hidden flex-col justify-between p-12 lg:flex">
        <Logo href="/" />
        <p className="max-w-md font-display text-5xl leading-tight">
          Run the glam shop <em>from one place.</em>
        </p>
        <span className="text-xs tracking-[0.2em] opacity-60">STEPH STUDIO</span>
      </div>
      <div className="flex items-center justify-center px-6 py-16">
        <LoginForm />
      </div>
    </div>
  )
}
