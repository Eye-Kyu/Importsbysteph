import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <span className="eyebrow text-accent-text">404</span>
      <h1 className="font-display text-6xl">
        This piece has <em>moved on.</em>
      </h1>
      <p className="max-w-sm text-muted">It may have sold out or been retired. The rest of the collection is still here.</p>
      <Link href="/shop" className="btn btn-solid">
        Back to the collection
      </Link>
    </div>
  )
}
