import { Providers } from '@/components/motion/Providers'
import { Cursor } from '@/components/motion/Cursor'
import { Header } from '@/components/store/Header'
import { Footer } from '@/components/store/Footer'
import { CartDrawer } from '@/components/store/CartDrawer'
import { WhatsAppFab } from '@/components/store/WhatsAppFab'
import { Toaster } from '@/components/ui/Toaster'
import { getSettings } from '@/lib/settings'
import { getCategories } from '@/lib/queries'
import { WHATSAPP } from '@/lib/whatsapp-number'

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [settings, cats] = await Promise.all([getSettings(), getCategories()])
  const categories = cats.map((c) => ({ name: c.name, slug: c.slug }))
  return (
    <Providers>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:bg-ink focus:px-4 focus:py-3 focus:text-bg">
        Skip to content
      </a>
      <Header
        announcement={settings.announcement}
        socials={{ instagram: settings.instagram, tiktok: settings.tiktok, whatsapp: WHATSAPP }}
        categories={categories}
      />
      <main id="main">{children}</main>
      <Footer settings={settings} categories={categories} />
      <CartDrawer />
      <WhatsAppFab />
      <Toaster />
      <Cursor />
    </Providers>
  )
}
