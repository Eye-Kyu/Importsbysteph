import Image from 'next/image'
import clsx from 'clsx'

/**
 * Product / campaign imagery. Until real photography is uploaded it renders a
 * tonal placeholder with a caption describing the shot that belongs there.
 */
export function Media({
  src,
  alt,
  label,
  className,
  sizes = '(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw',
  priority,
  zoom = true,
}: {
  src?: string | null
  alt: string
  label?: string
  className?: string
  sizes?: string
  priority?: boolean
  zoom?: boolean
}) {
  return (
    <div className={clsx(!/\b(absolute|fixed)\b/.test(className ?? '') && 'relative', 'overflow-hidden bg-photo', className)}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className={clsx('object-cover', zoom && 'zoom-img')}
        />
      ) : (
        <div
          role="img"
          aria-label={alt}
          className={clsx('absolute inset-0 flex items-center justify-center p-6 text-center', zoom && 'zoom-img')}
          style={{
            backgroundImage:
              'radial-gradient(120% 80% at 30% 20%, color-mix(in oklab, var(--photo) 70%, white 30%), var(--photo) 60%)',
          }}
        >
          <span className="eyebrow max-w-[22ch] text-photo-ink">{label ?? alt}</span>
        </div>
      )}
    </div>
  )
}
