'use client'
import { create } from 'zustand'

/** The shade photo previewed on a product page: set by the shade swatches, shown by the gallery. */
type ShadeState = {
  productId: string | null
  image: string | null
  set: (productId: string, image: string | null) => void
}

export const useShadePreview = create<ShadeState>()((set) => ({
  productId: null,
  image: null,
  set: (productId, image) => set({ productId, image }),
}))
