'use client'
import { AnimatePresence, motion } from 'motion/react'
import { Minus, Plus, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ksh } from '@/lib/format'
import { cartCount, cartSubtotal, useCart } from '@/store/cart'

export function CartDrawer() {
  const { items, open, setOpen, setQty, remove } = useCart()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [setOpen])
  if (!mounted) return null
  const subtotal = cartSubtotal(items)

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[80] bg-ink/35 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Your bag"
            className="fixed inset-y-0 right-0 z-[81] flex w-full flex-col bg-bg sm:w-[440px]"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.55, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4 md:px-7">
              <h2 className="font-display text-3xl">
                Your bag <span className="text-lg text-muted">({cartCount(items)})</span>
              </h2>
              <button onClick={() => setOpen(false)} aria-label="Close bag" className="-mr-2 flex h-11 w-11 items-center justify-center">
                <X size={20} strokeWidth={1.3} />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
                <p className="font-display text-3xl">Your bag is waiting.</p>
                <p className="text-sm text-muted">Start with our bestsellers, or take the 60-second Lip Match quiz.</p>
                <Link href="/shop" onClick={() => setOpen(false)} className="btn btn-solid">
                  Shop new in
                </Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-line overflow-y-auto px-5 md:px-7">
                  <AnimatePresence initial={false}>
                    {items.map((i) => (
                      <motion.li
                        key={i.variantId}
                        layout
                        initial={{ opacity: 0, x: 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, height: 0, transition: { duration: 0.3 } }}
                        className="flex gap-4 py-5"
                      >
                        <Link
                          href={`/product/${i.slug}`}
                          onClick={() => setOpen(false)}
                          className="h-28 w-22 shrink-0 bg-photo bg-cover bg-center"
                          style={i.image ? { backgroundImage: `url(${i.image})` } : undefined}
                          aria-label={i.name}
                        />
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <div className="flex justify-between gap-3">
                            <Link href={`/product/${i.slug}`} onClick={() => setOpen(false)} className="font-display text-xl leading-tight">
                              {i.name}
                            </Link>
                            <span className="shrink-0 text-sm">{ksh(i.price * i.qty)}</span>
                          </div>
                          <span className="text-xs text-muted">
                            {i.colour} · {i.size}
                          </span>
                          <div className="mt-auto flex items-center justify-between">
                            <div className="flex items-center border border-line">
                              <button onClick={() => setQty(i.variantId, i.qty - 1)} aria-label="Decrease quantity" className="flex h-10 w-10 items-center justify-center">
                                <Minus size={14} />
                              </button>
                              <span className="w-6 text-center text-sm tabular-nums">{i.qty}</span>
                              <button onClick={() => setQty(i.variantId, i.qty + 1)} aria-label="Increase quantity" className="flex h-10 w-10 items-center justify-center">
                                <Plus size={14} />
                              </button>
                            </div>
                            <button onClick={() => remove(i.variantId)} className="link-underline min-h-10 text-[11px] uppercase tracking-[0.14em] text-muted">
                              Remove
                            </button>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="flex flex-col gap-4 border-t border-line bg-soft px-5 py-5 md:px-7">
                  <div className="flex justify-between font-display text-2xl">
                    <span>Subtotal</span>
                    <span>{ksh(subtotal)}</span>
                  </div>
                  <p className="text-xs text-muted">Delivery calculated at checkout · Complimentary gift wrap</p>
                  <Link href="/checkout" onClick={() => setOpen(false)} className="btn btn-solid w-full">
                    Checkout — Pay with M-Pesa
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
