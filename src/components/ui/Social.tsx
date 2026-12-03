import clsx from 'clsx'

/** Brand marks (lucide no longer ships brand icons). 24×24, currentColor. */
const ICONS = {
  instagram: (
    <path d="M12 2.2c3.2 0 3.6 0 4.8.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1 .4 2.2.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .4-2.2.4-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-1.2-.1-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.4 2.2-.4C8.4 2.2 8.8 2.2 12 2.2Zm0 1.8c-3.1 0-3.5 0-4.7.1-1.1.1-1.7.2-2.1.4-.5.2-.9.4-1.2.8-.4.4-.6.7-.8 1.2-.2.4-.3 1-.4 2.1C2.7 9.8 2.7 10.2 2.7 12s0 2.2.1 3.4c.1 1.1.2 1.7.4 2.1.2.5.4.9.8 1.2.4.4.7.6 1.2.8.4.2 1 .3 2.1.4 1.2.1 1.6.1 4.7.1s3.5 0 4.7-.1c1.1-.1 1.7-.2 2.1-.4.5-.2.9-.4 1.2-.8.4-.4.6-.7.8-1.2.2-.4.3-1 .4-2.1.1-1.2.1-1.6.1-3.4s0-2.2-.1-3.4c-.1-1.1-.2-1.7-.4-2.1-.2-.5-.4-.9-.8-1.2-.4-.4-.7-.6-1.2-.8-.4-.2-1-.3-2.1-.4C15.5 4 15.1 4 12 4Zm0 3.1a4.9 4.9 0 1 1 0 9.8 4.9 4.9 0 0 1 0-9.8Zm0 1.8a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2Zm5.1-2.9a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3Z" />
  ),
  tiktok: (
    <path d="M16.6 2h-3.3v13.2a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9a6.3 6.3 0 1 0 5.3 6.2V8.6a8 8 0 0 0 4.4 1.3V6.6a4.5 4.5 0 0 1-4.4-4.6Z" />
  ),
  whatsapp: (
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-.7-.3-1.4-.7-2-1.3-.6-.5-1-1.1-1.4-1.8-.1-.2 0-.4.1-.5l.4-.5.3-.4v-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.6.6-.9 1.3-.9 2.1.1.9.4 1.8 1 2.6 1.1 1.6 2.5 2.9 4.2 3.7.5.2 1 .4 1.4.5.6.2 1.2.1 1.7 0 .6-.1 1.1-.5 1.4-1 .2-.4.2-.8.1-1.2-.1-.1-.3-.2-.5-.3Z" />
  ),
} as const

export type SocialLinks = { instagram?: string; tiktok?: string; whatsapp?: string }

export function socialItems(s: SocialLinks) {
  return [
    s.instagram && { key: 'instagram' as const, label: 'Instagram', href: `https://instagram.com/${s.instagram}`, handle: `@${s.instagram}` },
    s.tiktok && { key: 'tiktok' as const, label: 'TikTok', href: `https://www.tiktok.com/@${s.tiktok}`, handle: `@${s.tiktok}` },
    s.whatsapp && { key: 'whatsapp' as const, label: 'WhatsApp', href: `https://wa.me/${s.whatsapp}`, handle: 'Chat with Steph' },
  ].filter(Boolean) as { key: keyof typeof ICONS; label: string; href: string; handle: string }[]
}

export function SocialIcon({ name, size = 20, className }: { name: keyof typeof ICONS; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden className={className}>
      {ICONS[name]}
    </svg>
  )
}

/** Row of round icon buttons that lift and fill on hover. */
export function SocialRow({ links, className, size = 'md' }: { links: SocialLinks; className?: string; size?: 'sm' | 'md' }) {
  return (
    <ul className={clsx('flex flex-wrap items-center gap-2.5', className)}>
      {socialItems(links).map((s) => (
        <li key={s.key}>
          <a
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${s.label} (opens in a new tab)`}
            title={s.label}
            className={clsx(
              'social-chip flex items-center justify-center rounded-full border border-current/25 transition-[transform,background-color,color,border-color] duration-300 hover:-translate-y-0.5 hover:border-accent hover:bg-accent hover:text-accent-ink',
              size === 'sm' ? 'h-10 w-10' : 'h-12 w-12',
            )}
          >
            <SocialIcon name={s.key} size={size === 'sm' ? 17 : 20} />
          </a>
        </li>
      ))}
    </ul>
  )
}
