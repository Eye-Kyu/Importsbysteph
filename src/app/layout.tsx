import type { Metadata, Viewport } from 'next'
import './globals.css'
import { InlineScript } from '@/components/InlineScript'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: { default: 'Imports by Steph — Glam Shop · Lipsticks, Glosses & Liners', template: '%s · Imports by Steph' },
  description:
    'Lipsticks, glosses, liners and lip care in Nairobi. Find your lip match, pay with M-Pesa and get it delivered today.',
  openGraph: { siteName: 'Imports by Steph', type: 'website', locale: 'en_KE', images: ['/brand/og.jpeg'] },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
}

// Runs before paint so the page never flashes the wrong theme.
// Saved choice wins; otherwise it follows the device’s light/dark setting.
const themeScript = `(function(){try{var t=localStorage.getItem('ibs-theme');if(t!=='day'&&t!=='night'){t=matchMedia('(prefers-color-scheme: dark)').matches?'night':'day'}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='day'}})()`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-KE" data-theme="day" suppressHydrationWarning>
      <head>
        <InlineScript html={themeScript} />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  )
}
