import 'server-only'
import { db, schema } from '@/db'

import { DEFAULT_DELIVERY, type DeliveryOption } from './settings-defaults'

export type { DeliveryOption }

export type StoreSettings = {
  delivery: DeliveryOption[]
  sameDayCutoffHour: number
  lowStockThreshold: number
  announcement: string
  boutiqueAddress: string
  openingHours: string
  instagram: string
  tiktok: string
}

export const DEFAULT_SETTINGS: StoreSettings = {
  delivery: DEFAULT_DELIVERY,
  sameDayCutoffHour: 14,
  lowStockThreshold: 3,
  announcement: 'Same-day delivery in Nairobi · M-Pesa or card · 100% authentic imports',
  boutiqueAddress: 'Nairobi, Kenya',
  openingHours: '',
  instagram: 'importsbysteph',
  tiktok: 'importsbysteph',
}

export async function getSettings(): Promise<StoreSettings> {
  try {
    const rows = await db.select().from(schema.settings)
    const out: Record<string, unknown> = { ...DEFAULT_SETTINGS }
    for (const r of rows) out[r.key] = r.value
    return out as StoreSettings
  } catch {
    return DEFAULT_SETTINGS
  }
}
