import { getSettings } from '@/lib/settings'
import { CheckoutForm } from '@/components/store/CheckoutForm'
import { cardMode } from '@/lib/card'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Checkout' }

export default async function Checkout() {
  const s = await getSettings()
  return <CheckoutForm delivery={s.delivery} cutoffHour={s.sameDayCutoffHour} card={cardMode()} />
}
