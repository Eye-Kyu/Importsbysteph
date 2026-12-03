import Link from 'next/link'
import { PageHead } from '@/components/admin/AdminShell'
import { StoryForm } from '@/components/admin/StoryForm'
import { storyFormData } from '../data'

export default async function NewStory() {
  const { groups, products } = await storyFormData()
  return (
    <>
      <Link href="/admin/stories" className="link-underline mb-4 inline-block text-xs uppercase tracking-[0.14em] text-muted">← Stories</Link>
      <PageHead title="New story" />
      <StoryForm groups={groups} products={products} />
    </>
  )
}
