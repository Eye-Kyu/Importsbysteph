'use client'
import { useState } from 'react'
import { saveStory } from '@/app/admin/actions'
import type { Story } from '@/db/schema'
import { isVideoUrl } from '@/lib/format'
import { ActionNotice, Field, ImageField, SubmitButton, Toggle, useAction } from './ui'

const GROUPS = ['New batch', 'Bestsellers', 'Featured', 'Promo', 'Just landed', 'Restock']

/** One slide. Slides with the same circle name play one after another in that circle. */
export function StoryForm({ story, groups, products }: { story?: Story; groups: string[]; products: { slug: string; name: string }[] }) {
  const [state, action] = useAction(saveStory)
  const [media, setMedia] = useState(story?.media ?? '')
  const video = media ? isVideoUrl(media) : false
  const suggestions = [...new Set([...groups, ...GROUPS])]
  const expires = story?.expiresAt ? new Date(story.expiresAt.getTime() + 3 * 3600e3).toISOString().slice(0, 10) : ''

  return (
    <form action={action} className="flex flex-col gap-6">
      {story && <input type="hidden" name="id" value={story.id} />}
      <ActionNotice state={state} />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <section className="flex flex-col gap-3 border border-line bg-card p-5 md:p-6">
          <ImageField name="media" defaultValue={story?.media} label="Photo or short video (MP4, under 8 MB)" aspect="aspect-[9/16] max-h-[70vh]" onChange={setMedia} />
          <p className="text-xs text-muted">Shoot it upright (9:16), like an Instagram story. Videos play once with sound off until the viewer taps unmute.</p>
        </section>
        <section className="flex flex-col gap-4 border border-line bg-card p-5 md:p-6">
          <Field label="Circle name" hint="Slides with the same name play together, e.g. New batch, Bestsellers, Featured, Promo">
            <input name="group" required maxLength={24} list="story-groups" defaultValue={story?.group ?? ''} className="field" />
            <datalist id="story-groups">
              {suggestions.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
          </Field>
          <Field label="Caption" hint="Optional, shown at the bottom, e.g. “The Lilac Drop is here 💜”">
            <input name="caption" maxLength={120} defaultValue={story?.caption ?? ''} className="field" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Button links to" hint="A product, or any page like /shop?sort=new">
              <input name="href" list="story-links" defaultValue={story?.href ?? ''} placeholder="/product/…" className="field" />
              <datalist id="story-links">
                <option value="/shop?sort=new">New in</option>
                <option value="/shop/bundles">Bundles</option>
                <option value="/lip-match">Lip Match</option>
                {products.map((p) => (
                  <option key={p.slug} value={`/product/${p.slug}`}>
                    {p.name}
                  </option>
                ))}
              </datalist>
            </Field>
            <Field label="Button text" hint="Default: Shop now">
              <input name="ctaLabel" maxLength={30} defaultValue={story?.ctaLabel ?? ''} placeholder="Shop now" className="field" />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Seconds on screen" hint={video ? 'Videos play to the end' : 'Photos, 2–15'}>
              <input name="durationSec" type="number" min={2} max={15} defaultValue={story?.durationSec ?? 5} disabled={video} className="field" />
            </Field>
            <Field label="Order" hint="Lower plays first">
              <input name="sortOrder" type="number" defaultValue={story?.sortOrder ?? 0} className="field" />
            </Field>
            <Field label="Take down after" hint="Optional">
              <input name="expiresAt" type="date" defaultValue={expires} className="field" />
            </Field>
          </div>
          <Toggle name="active" defaultChecked={story?.active ?? true} label="Live on the homepage" />
        </section>
      </div>
      <div className="flex justify-end">
        <SubmitButton className="w-full md:w-auto">{story ? 'Save story' : 'Post story'}</SubmitButton>
      </div>
    </form>
  )
}
