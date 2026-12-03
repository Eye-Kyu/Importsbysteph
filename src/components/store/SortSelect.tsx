'use client'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

export function SortSelect({ value }: { value: string }) {
  const router = useRouter()
  const path = usePathname()
  const params = useSearchParams()
  return (
    <label className="flex items-center gap-2 text-[12px] uppercase tracking-[0.12em]">
      <span className="hidden sm:inline">Sort</span>
      <select
        value={value}
        onChange={(e) => {
          const p = new URLSearchParams(params.toString())
          if (e.target.value) p.set('sort', e.target.value)
          else p.delete('sort')
          router.push(`${path}?${p.toString()}`, { scroll: false })
        }}
        className="h-10 border border-line bg-bg px-3 text-[13px] normal-case tracking-normal"
      >
        <option value="">Featured</option>
        <option value="new">Newest</option>
        <option value="price-asc">Price, low to high</option>
        <option value="price-desc">Price, high to low</option>
      </select>
    </label>
  )
}
