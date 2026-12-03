import Image from 'next/image'
import Link from 'next/link'
import clsx from 'clsx'

/** The Imports by Steph wordmark. Black in light mode, lilac in dark mode (see .logo-ink / .logo-lilac). */
export function Logo({ compact = false, href = '/', className }: { compact?: boolean; href?: string; className?: string }) {
  const h = compact ? 'h-10' : 'h-11 md:h-14'
  return (
    <Link href={href} aria-label="Imports by Steph — home" className={clsx('flex items-center', className)}>
      <Image src="/brand/logo-ink.png" alt="Imports by Steph — Glam Shop" width={963} height={452} priority className={clsx('logo-ink w-auto', h)} />
      <Image src="/brand/logo-lilac.png" alt="" aria-hidden width={963} height={452} priority className={clsx('logo-lilac w-auto', h)} />
    </Link>
  )
}
