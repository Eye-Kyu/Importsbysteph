import Link from 'next/link'
import { Newsletter } from './Newsletter'
import type { StoreSettings } from '@/lib/settings'
import { SocialIcon, socialItems } from '@/components/ui/Social'
import { WHATSAPP } from '@/lib/whatsapp-number'

export function Footer({ settings }: { settings: StoreSettings }) {
  const socials = socialItems({ ...settings, whatsapp: WHATSAPP })
  return (
    <footer className="bg-band text-band-ink">
      <div className="container-lux flex flex-col gap-14 pb-28 pt-16 md:pb-10 md:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_1fr]">
          <div className="flex max-w-lg flex-col gap-4">
            <h2 className="font-display text-4xl leading-tight">Join the Glam List</h2>
            <p className="text-sm leading-relaxed opacity-80">
              First dibs on every new shade, restock alerts for your favourites, and a birthday treat from Steph.
            </p>
            <Newsletter />
          </div>
          <div className="grid grid-cols-2 gap-10 text-sm leading-8 sm:grid-cols-3">
            <div className="flex flex-col">
              <span className="eyebrow mb-3 opacity-60">Shop</span>
              <Link href="/shop?sort=new">New In</Link>
              <Link href="/shop/lipstick">Lipsticks</Link>
              <Link href="/shop/lip-gloss">Lip Gloss</Link>
              <Link href="/shop/lip-liner">Lip Liners</Link>
              <Link href="/shop/lip-care">Lip Care</Link>
              <Link href="/shop/bundles">Bundles</Link>
            </div>
            <div className="flex flex-col">
              <span className="eyebrow mb-3 opacity-60">Help</span>
              <Link href="/lip-match">Lip Match quiz</Link>
              <Link href="/help#delivery">Delivery zones</Link>
              <Link href="/help#returns">No returns policy</Link>
              <Link href="/help#authenticity">Authenticity</Link>
            </div>
            <div className="col-span-2 flex flex-col sm:col-span-1">
              <span className="eyebrow mb-3 opacity-60">Follow the glam</span>
              {socials.map((s) => (
                <a key={s.key} href={s.href} target="_blank" rel="noopener noreferrer" className="group/s flex items-center gap-3 py-0.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-band-ink/25 transition-[transform,background-color,color,border-color] duration-300 group-hover/s:-translate-y-0.5 group-hover/s:rotate-[-8deg] group-hover/s:border-accent group-hover/s:bg-accent group-hover/s:text-accent-ink">
                    <SocialIcon name={s.key} size={15} />
                  </span>
                  <span className="link-underline">{s.label}</span>
                </a>
              ))}
              <span className="mt-4 text-xs leading-6 opacity-60">
                Online store · Delivered across Kenya
                <br />
                Pick-up point: {settings.boutiqueAddress}
                {settings.openingHours && <> · {settings.openingHours}</>}
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-band-ink/20 pt-7 text-xs tracking-[0.12em] opacity-70">
          <span>© {new Date().getFullYear()} Imports by Steph · Glam Shop</span>
          <a href="https://studiomizani.com" target="_blank" rel="noopener noreferrer" className="link-underline">
            Crafted by Studio Mizani
          </a>
        </div>
      </div>
    </footer>
  )
}
