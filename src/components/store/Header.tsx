'use client'
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react'
import { Heart, Menu, Search, ShoppingBag, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import clsx from 'clsx'
import { Logo } from '@/components/ui/Logo'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { cartCount, useCart } from '@/store/cart'
import { useWishlist } from '@/store/wishlist'

const NAV = [
  { href: '/shop?sort=new', label: 'New In' },
  { href: '/shop/lipstick', label: 'Lipsticks' },
  { href: '/shop/lip-gloss', label: 'Gloss' },
  { href: '/shop/lip-liner', label: 'Liners' },
  { href: '/shop/lip-care', label: 'Lip Care' },
  { href: '/shop/bundles', label: 'Bundles' },
  { href: '/lip-match', label: 'Lip Match' },
]

export function Header({ announcement }: { announcement: string }) {
  const pathname = usePathname()
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { scrollY } = useScroll()
  const items = useCart((s) => s.items)
  const pulse = useCart((s) => s.pulse)
  const setOpen = useCart((s) => s.setOpen)
  const wishCount = useWishlist((s) => s.ids.length)
  const [mounted, setMounted] = useState(false)
  const bagRef = useRef<HTMLSpanElement>(null)

  useEffect(() => setMounted(true), [])
  useEffect(() => setMenu(false), [pathname])
  useEffect(() => {
    document.body.style.overflow = menu || search ? 'hidden' : ''
  }, [menu, search])

  // Bounce the bag when something lands in it
  useEffect(() => {
    if (!pulse || !bagRef.current) return
    const el = bagRef.current
    el.classList.remove('bag-bump')
    void el.offsetWidth
    el.classList.add('bag-bump')
  }, [pulse])

  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0
    setScrolled(y > 40)
    setHidden(y > 240 && y > prev && !menu)
  })

  const count = mounted ? cartCount(items) : 0

  return (
    <>
      <div className="bg-band px-4 py-2.5 text-center text-[10px] uppercase tracking-[0.18em] text-band-ink md:text-[11px]">
        {announcement}
      </div>
      <motion.header
        animate={{ y: hidden ? '-100%' : '0%' }}
        transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
        className={clsx(
          'sticky top-0 z-50 border-b transition-[background-color,border-color,backdrop-filter] duration-500',
          scrolled ? 'border-line bg-bg/85 backdrop-blur-xl' : 'border-transparent bg-bg',
        )}
      >
        <div className="container-lux grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-4 md:h-20">
          {/* Left: desktop nav, or menu button below lg */}
          <nav aria-label="Main" className="hidden items-center gap-5 text-[11.5px] uppercase tracking-[0.12em] xl:flex">
            {NAV.filter((n) => n.href !== '/lip-match').map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={pathname === n.href.split('?')[0] ? 'page' : undefined}
                className="link-underline"
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1 xl:hidden">
            <button onClick={() => setMenu(true)} aria-label="Open menu" aria-expanded={menu} className="-ml-2 flex h-11 w-11 items-center justify-center">
              <Menu size={22} strokeWidth={1.3} />
            </button>
            <button onClick={() => setSearch(true)} aria-label="Search" className="flex h-11 w-11 items-center justify-center md:hidden">
              <Search size={20} strokeWidth={1.3} />
            </button>
          </div>

          <Logo />

          <div className="flex items-center justify-end gap-0.5 md:gap-1">
            <Link href="/lip-match" className="mr-2 hidden h-10 items-center rounded-full bg-accent px-4 text-[11px] uppercase tracking-[0.14em] text-accent-ink transition-transform hover:-translate-y-0.5 xl:flex">
              Find your lip match
            </Link>
            <ThemeToggle />
            <button onClick={() => setSearch(true)} aria-label="Search" className="hidden h-11 w-11 items-center justify-center md:flex">
              <Search size={20} strokeWidth={1.3} />
            </button>
            <Link href="/wishlist" aria-label={`Wishlist (${mounted ? wishCount : 0})`} className="relative hidden h-11 w-11 items-center justify-center sm:flex">
              <Heart size={20} strokeWidth={1.3} />
              {mounted && wishCount > 0 && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-accent" />}
            </Link>
            <button
              onClick={() => setOpen(true)}
              aria-label={`Open bag, ${count} items`}
              className="relative -mr-2 flex h-11 min-w-11 items-center justify-center gap-1.5 px-2"
            >
              <span ref={bagRef} data-bag-target className="inline-flex">
                <ShoppingBag size={20} strokeWidth={1.3} />
              </span>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={count}
                  initial={{ y: -10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 10, opacity: 0 }}
                  className="text-[13px] tabular-nums"
                >
                  {count}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </div>
      </motion.header>

      {/* Mobile / tablet menu */}
      <AnimatePresence>
        {menu && (
          <motion.div
            className="fixed inset-0 z-[60] flex flex-col bg-bg xl:hidden"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.6, ease: [0.7, 0, 0.2, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
          >
            <div className="container-lux flex h-16 items-center justify-between md:h-20">
              <button onClick={() => setMenu(false)} aria-label="Close menu" className="-ml-2 flex h-11 w-11 items-center justify-center">
                <X size={22} strokeWidth={1.3} />
              </button>
              <Logo compact />
              <span className="w-11" />
            </div>
            <nav className="container-lux flex flex-1 flex-col justify-center gap-2 pb-10" aria-label="Mobile">
              {[...NAV, { href: '/wishlist', label: 'Wishlist' }].map((n, i) => (
                <motion.div
                  key={n.href}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 + i * 0.06, duration: 0.6 }}
                >
                  <Link href={n.href} onClick={() => setMenu(false)} className="block py-1.5 font-display text-4xl md:text-6xl">
                    {n.label}
                  </Link>
                </motion.div>
              ))}
            </nav>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 0.6 } }}
              className="container-lux flex flex-wrap items-center justify-between gap-4 border-t border-line py-6 text-xs uppercase tracking-[0.16em] text-muted"
            >
              <span>Same-day in Nairobi</span>
              <span>Pay with M-Pesa</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <SearchOverlay open={search} onClose={() => setSearch(false)} />
    </>
  )
}

function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter()
  const [q, setQ] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 200)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] bg-ink/40 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.form
            role="search"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault()
              onClose()
              router.push(`/shop?q=${encodeURIComponent(q)}`)
            }}
            initial={{ y: '-100%' }}
            animate={{ y: 0 }}
            exit={{ y: '-100%' }}
            transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
            className="bg-bg"
          >
            <div className="container-lux flex items-center gap-4 py-8 md:py-12">
              <Search size={24} strokeWidth={1.2} className="shrink-0 text-muted" />
              <label htmlFor="site-search" className="sr-only">
                Search the shop
              </label>
              <input
                id="site-search"
                ref={input}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search glosses, liners, shades…"
                className="min-w-0 flex-1 bg-transparent font-display text-3xl outline-none placeholder:text-muted/70 md:text-5xl"
              />
              <button type="button" onClick={onClose} aria-label="Close search" className="flex h-11 w-11 items-center justify-center">
                <X size={22} strokeWidth={1.3} />
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
