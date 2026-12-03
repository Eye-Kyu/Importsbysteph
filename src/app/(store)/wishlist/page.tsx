'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ProductCard } from '@/components/store/ProductCard'
import type { CardProduct } from '@/lib/queries'
import { useWishlist } from '@/store/wishlist'

export default function WishlistPage() {
  const ids = useWishlist((s) => s.ids)
  const [items, setItems] = useState<CardProduct[] | null>(null)
  useEffect(() => {
    if (!ids.length) return setItems([])
    fetch(`/api/products?ids=${ids.join(',')}`)
      .then((r) => r.json())
      .then((j) => setItems(j.items))
  }, [ids])

  return (
    <div className="container-lux pb-24 pt-10 md:pt-16">
      <h1 className="mb-10 font-display text-[clamp(48px,9vw,88px)] leading-[0.95]">
        Your <em>wishlist</em>
      </h1>
      {items === null ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="aspect-[3/4] animate-pulse bg-photo" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-start gap-5">
          <p className="max-w-md text-muted">Tap the heart on anything you love. We’ll keep it here — and you’ll be first to know if it’s running low.</p>
          <Link href="/shop" className="btn btn-solid">
            Start browsing
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4 lg:gap-x-6">
          {items.map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </div>
      )}
    </div>
  )
}
