'use client'
import { AnimatePresence, motion } from 'motion/react'
import { BadgeCheck, LayoutGrid, Package, Tags, ShoppingCart, Megaphone, Image as ImageIcon, CircleDot, MessageSquareQuote, Settings, LogOut, Menu, X, ExternalLink } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import clsx from 'clsx'
import { logout } from '@/app/admin/actions'
import { Logo } from '@/components/ui/Logo'
import { ThemeToggle } from '@/components/ui/ThemeToggle'

const NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutGrid },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { href: '/admin/products', label: 'Products', icon: Package },
  { href: '/admin/categories', label: 'Categories', icon: Tags },
  { href: '/admin/brands', label: 'Brands', icon: BadgeCheck },
  { href: '/admin/campaigns', label: 'Campaigns', icon: Megaphone },
  { href: '/admin/stories', label: 'Stories', icon: CircleDot },
  { href: '/admin/looks', label: 'Lookbooks', icon: ImageIcon },
  { href: '/admin/reviews', label: 'Reviews', icon: MessageSquareQuote },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
]

export function AdminShell({ children, name, pending }: { children: React.ReactNode; name: string; pending: number }) {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [path])
  const isActive = (href: string) => (href === '/admin' ? path === '/admin' : path.startsWith(href))

  const nav = (
    <nav className="flex flex-col gap-0.5" aria-label="Admin">
      {NAV.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(href) ? 'page' : undefined}
          className={clsx('relative flex min-h-11 items-center gap-3 px-3 text-sm transition-colors', isActive(href) ? 'text-band' : 'text-band-ink/80 hover:text-band-ink')}
        >
          {isActive(href) && <motion.span layoutId="admin-nav" className="absolute inset-0 bg-band-ink" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
          <Icon size={17} strokeWidth={1.5} className="relative" />
          <span className="relative flex-1">{label}</span>
          {label === 'Orders' && pending > 0 && <span className="relative rounded-full bg-accent px-2 py-0.5 text-[11px] text-accent-ink">{pending}</span>}
        </Link>
      ))}
    </nav>
  )
  const footer = (
    <div className="mt-auto flex flex-col gap-1 pt-6 text-sm">
      <a href="/" target="_blank" className="flex min-h-11 items-center gap-3 px-3 text-band-ink/80 hover:text-band-ink">
        <ExternalLink size={16} strokeWidth={1.5} /> View live store
      </a>
      <form action={logout}>
        <button className="flex min-h-11 w-full items-center gap-3 px-3 text-band-ink/80 hover:text-band-ink">
          <LogOut size={16} strokeWidth={1.5} /> Sign out · {name}
        </button>
      </form>
    </div>
  )

  return (
    <div className="min-h-dvh bg-soft lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-band px-4 py-7 text-band-ink lg:flex">
        <Brand />
        <div className="mt-10">{nav}</div>
        {footer}
      </aside>

      {/* Phone / tablet top bar */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between bg-band px-4 text-band-ink lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open admin menu" className="flex h-11 w-11 items-center justify-center">
          <Menu size={22} strokeWidth={1.3} />
        </button>
        <Brand />
        <span className="w-11" />
      </header>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-50 bg-black/40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-band px-4 py-6 text-band-ink lg:hidden"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.4, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <div className="mb-8 flex items-center justify-between">
                <Brand />
                <button onClick={() => setOpen(false)} aria-label="Close menu" className="flex h-11 w-11 items-center justify-center">
                  <X size={20} />
                </button>
              </div>
              {nav}
              {footer}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="min-w-0 flex-1">
        <div className="hidden justify-end px-10 pt-6 lg:flex">
          <ThemeToggle />
        </div>
        <motion.main key={path} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="mx-auto max-w-6xl px-4 pb-24 pt-6 md:px-8 lg:px-10 lg:pt-2">
          {children}
        </motion.main>
      </div>
    </div>
  )
}

function Brand() {
  return (
    <div className="flex flex-col gap-1 px-3 leading-none">
      <Logo compact href="/admin" />
      <span className="text-[9px] tracking-[0.4em] opacity-60">STUDIO</span>
    </div>
  )
}

export function PageHead({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-4xl leading-none md:text-5xl">{title}</h1>
        {sub && <p className="text-sm text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  )
}
