'use client'
import { motion } from 'motion/react'
import { useActionState } from 'react'
import { login } from '../actions'
import { SubmitButton } from '@/components/admin/ui'
import { Logo } from '@/components/ui/Logo'

export function LoginForm() {
  const [state, action] = useActionState(login, undefined)
  return (
    <motion.form action={action} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex w-full max-w-sm flex-col gap-5">
      <Logo compact className="lg:hidden" />
      <h1 className="font-display text-4xl">Sign in</h1>
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] text-muted">Email</span>
        <input name="email" type="email" autoComplete="username" required className="field" />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] text-muted">Password</span>
        <input name="password" type="password" autoComplete="current-password" required className="field" />
      </label>
      {state?.error && (
        <motion.p key={state.error} initial={{ x: -8 }} animate={{ x: [8, -6, 4, 0] }} role="alert" className="text-sm text-accent-text">
          {state.error}
        </motion.p>
      )}
      <SubmitButton className="w-full">Sign in</SubmitButton>
    </motion.form>
  )
}
