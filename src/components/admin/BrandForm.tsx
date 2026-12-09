'use client'
import { saveBrand } from '@/app/admin/actions'
import type { Brand } from '@/db/schema'
import { ActionNotice, Field, ImageField, SubmitButton, useAction } from './ui'

export function BrandForm({ brand }: { brand?: Brand }) {
  const [state, action] = useAction(saveBrand)
  return (
    <form action={action} className="flex flex-col gap-6">
      {brand && <input type="hidden" name="id" value={brand.id} />}
      <ActionNotice state={state} />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="flex flex-col gap-4 border border-line bg-card p-5 md:p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Brand name" hint="e.g. Rhode">
              <input name="name" required defaultValue={brand?.name} className="field" />
            </Field>
            <Field label="Web address" hint="Leave blank to create from the name: /brand/rhode">
              <input name="slug" defaultValue={brand?.slug} className="field" />
            </Field>
          </div>
          <Field label="About the brand (optional)" hint="Shown at the top of the brand's page.">
            <textarea name="description" rows={3} defaultValue={brand?.description ?? ''} className="field h-auto py-3" />
          </Field>
          <Field label="Order" hint="Lower numbers come first in the brand filter.">
            <input name="sortOrder" type="number" defaultValue={brand?.sortOrder ?? 0} className="field w-32" />
          </Field>
        </section>
        <section className="border border-line bg-card p-5 md:p-6">
          <ImageField name="logo" label="Logo (optional)" aspect="aspect-[3/2]" defaultValue={brand?.logo} />
        </section>
      </div>
      <div className="flex justify-end">
        <SubmitButton className="w-full md:w-auto">{brand ? 'Save changes' : 'Create brand'}</SubmitButton>
      </div>
    </form>
  )
}
