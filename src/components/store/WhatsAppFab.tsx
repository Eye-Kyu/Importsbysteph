'use client'
import { motion } from 'motion/react'
import { MessageCircle } from 'lucide-react'
import { usePathname } from 'next/navigation'

export function waLink(text: string) {
  const n = process.env.NEXT_PUBLIC_WHATSAPP || ''
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`
}

/** Floating “Shade help” — collapses to an icon on mobile. */
export function WhatsAppFab() {
  const path = usePathname()
  if (path.startsWith('/checkout') || path.startsWith('/product/')) return null
  return (
    <motion.a
      href={waLink('Hi Steph, I need help finding my lip shade 💄')}
      target="_blank"
      rel="noopener noreferrer"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0, transition: { delay: 1.5 } }}
      whileHover={{ y: -3 }}
      className="group fixed bottom-5 right-5 z-40 flex h-14 items-center gap-3 rounded-full bg-accent px-4 text-accent-ink shadow-[0_12px_30px_-10px_rgba(0,0,0,.45)] md:bottom-8 md:right-8 md:px-5"
      aria-label="Get shade help from Steph on WhatsApp"
    >
      <MessageCircle size={22} strokeWidth={1.4} />
      <span className="hidden text-[11px] uppercase tracking-[0.18em] md:inline">Shade help</span>
    </motion.a>
  )
}
