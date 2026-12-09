'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useCart } from '@/store/cart'

/**
 * Runs on the order page: empties the bag once the order is paid, keeps checking
 * while a payment is being confirmed, and offers “Try again” when it failed.
 */
export function OrderPayActions({ id, status, method }: { id: string; status: string; method: 'MPESA' | 'CARD' | 'CASH' }) {
  const router = useRouter()
  const clear = useCart((s) => s.clear)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const paid = status !== 'PENDING_PAYMENT' && status !== 'FAILED'

  useEffect(() => {
    if (paid) clear()
  }, [paid, clear])

  useEffect(() => {
    if (status !== 'PENDING_PAYMENT') return
    const t = setInterval(async () => {
      const j = await fetch(`/api/orders/${id}`, { cache: 'no-store' }).then((r) => r.json()).catch(() => null)
      if (j && j.status !== 'PENDING_PAYMENT') router.refresh()
    }, 3000)
    return () => clearInterval(t)
  }, [id, status, router])

  if (status !== 'FAILED') return null

  async function retry() {
    setBusy(true)
    setError('')
    const r = await fetch(`/api/orders/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) {
      setBusy(false)
      setError(j.error ?? 'Please try again in a moment.')
      return
    }
    if (j.redirect) window.location.assign(j.redirect)
    else router.refresh()
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <button onClick={retry} disabled={busy} className="btn btn-solid min-h-14 px-8">
        {busy ? 'Opening…' : method === 'CARD' ? 'Try the card again' : 'Send the M-Pesa prompt again'}
      </button>
      {error && <p className="text-sm text-accent-text">{error}</p>}
    </div>
  )
}
