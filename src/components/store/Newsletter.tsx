'use client'
import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'

export function Newsletter() {
  const [contact, setContact] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setState('busy')
    const r = await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contact }) })
    setState(r.ok ? 'done' : 'error')
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <AnimatePresence mode="wait">
        {state === 'done' ? (
          <motion.p key="done" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="font-display text-2xl">
            You’re on the Glam List 💜 You’ll hear from us first.
          </motion.p>
        ) : (
          <motion.div key="form" exit={{ opacity: 0 }} className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="circle" className="sr-only">
              Email or phone number
            </label>
            <input
              id="circle"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Email or phone number"
              className="h-13 min-w-0 flex-1 border border-band-ink/35 bg-transparent px-4 text-sm text-band-ink outline-none placeholder:text-band-ink/60 focus:border-band-ink"
            />
            <button disabled={state === 'busy'} className="btn bg-band-ink text-band">
              {state === 'busy' ? 'Joining…' : 'Join'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      {state === 'error' && <p className="text-xs text-band-ink/80">That didn’t look like an email or Kenyan phone number.</p>}
    </form>
  )
}
