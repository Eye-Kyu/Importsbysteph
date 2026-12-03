'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type CartItem = {
  variantId: string
  productId: string
  slug: string
  name: string
  colour: string
  size: string
  price: number
  image: string | null
  qty: number
}

type CartState = {
  items: CartItem[]
  open: boolean
  /** bumps every time something is added — drives the bag icon animation */
  pulse: number
  add: (item: Omit<CartItem, 'qty'>, qty?: number) => void
  setQty: (variantId: string, qty: number) => void
  remove: (variantId: string) => void
  clear: () => void
  setOpen: (open: boolean) => void
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      open: false,
      pulse: 0,
      add: (item, qty = 1) =>
        set((s) => {
          const existing = s.items.find((i) => i.variantId === item.variantId)
          const items = existing
            ? s.items.map((i) => (i.variantId === item.variantId ? { ...i, qty: Math.min(i.qty + qty, 10) } : i))
            : [...s.items, { ...item, qty }]
          return { items, pulse: s.pulse + 1 }
        }),
      setQty: (variantId, qty) =>
        set((s) => ({
          items: qty <= 0 ? s.items.filter((i) => i.variantId !== variantId) : s.items.map((i) => (i.variantId === variantId ? { ...i, qty: Math.min(qty, 10) } : i)),
        })),
      remove: (variantId) => set((s) => ({ items: s.items.filter((i) => i.variantId !== variantId) })),
      clear: () => set({ items: [] }),
      setOpen: (open) => set({ open }),
    }),
    { name: 'ibs-bag', partialize: (s) => ({ items: s.items }) },
  ),
)

export const cartCount = (items: CartItem[]) => items.reduce((n, i) => n + i.qty, 0)
export const cartSubtotal = (items: CartItem[]) => items.reduce((n, i) => n + i.qty * i.price, 0)
