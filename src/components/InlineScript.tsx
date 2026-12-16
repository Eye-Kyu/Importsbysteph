'use client'
// Must be a Client Component: it renders on both server and client, so the
// `typeof window` check below can differ between the two. As a Server Component
// it would always render text/javascript and React would still warn.

/**
 * Inline <script> that runs during HTML parsing (before first paint).
 * Rendered as text/javascript on the server and text/plain on the client so
 * React doesn't warn about rendering a <script> tag; suppressHydrationWarning
 * covers the type mismatch.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
