'use client'
import { saveCategory } from '@/app/admin/actions'
import type { Category } from '@/db/schema'
import { CATEGORY_TYPE_LABEL } from '@/lib/format'
import { ActionNotice, Field, ImageField, SubmitButton, Toggle, useAction } from './ui'

export function CategoryForm({ category }: { category?: Category }) {
  const [state, action] = useAction(saveCategory)
  return (
    <form action={action} className="flex flex-col gap-6">
      {category && <input type="hidden" name="id" value={category.id} />}
      <ActionNotice state={state} />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="flex flex-col gap-4 border border-line bg-card p-5 md:p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Name" hint="Shown in the menu and on the Shop page, e.g. Blush">
              <input name="name" required defaultValue={category?.name} className="field" />
            </Field>
            <Field label="Web address" hint="Leave blank to create from the name: /shop/blush">
              <input name="slug" defaultValue={category?.slug} className="field" />
            </Field>
          </div>
          <Field label="Type" hint="Decides whether Lip Match recommends these products.">
            <select name="type" defaultValue={category?.type ?? 'other'} className="field">
              {Object.entries(CATEGORY_TYPE_LABEL).map(([k, label]) => (
                <option key={k} value={k}>{label}</option>
              ))}
            </select>
          </Field>
          <Field label="Short line under the homepage circle" hint="e.g. Glass shine, Soft flush">
            <input name="tagline" maxLength={40} defaultValue={category?.tagline ?? ''} className="field" />
          </Field>
          <Field label="Shop page intro" hint="One or two sentences shown at the top of this category.">
            <textarea name="description" rows={3} defaultValue={category?.description ?? ''} className="field h-auto py-3" />
          </Field>
          <Field label="Order" hint="Lower numbers come first in the menu and on the homepage.">
            <input name="sortOrder" type="number" defaultValue={category?.sortOrder ?? 0} className="field w-32" />
          </Field>
        </section>
        <section className="flex flex-col gap-3 border border-line bg-card p-5 md:p-6">
          <Toggle name="showOnHome" defaultChecked={category?.showOnHome ?? true} label="Show on homepage" sub="As a circle under “Shop by category”" />
          <ImageField name="image" label="Homepage circle photo (optional: a product photo is used otherwise)" aspect="aspect-square" defaultValue={category?.image} />
        </section>
      </div>
      <div className="flex justify-end">
        <SubmitButton className="w-full md:w-auto">{category ? 'Save changes' : 'Create category'}</SubmitButton>
      </div>
    </form>
  )
}
