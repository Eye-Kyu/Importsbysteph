import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import { deleteStory } from '@/app/admin/actions'
import { PageHead } from '@/components/admin/AdminShell'
import { StoryForm } from '@/components/admin/StoryForm'
import { storyFormData } from '../data'

export default async function EditStory({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [story, { groups, products }] = await Promise.all([db.query.stories.findFirst({ where: eq(schema.stories.id, id) }), storyFormData()])
  if (!story) notFound()
  return (
    <>
      <Link href="/admin/stories" className="link-underline mb-4 inline-block text-xs uppercase tracking-[0.14em] text-muted">← Stories</Link>
      <PageHead
        title={`${story.group} story`}
        action={
          <form action={deleteStory}>
            <input type="hidden" name="id" value={story.id} />
            <button className="btn min-h-11 text-muted hover:text-accent-text">Delete</button>
          </form>
        }
      />
      <StoryForm story={story} groups={groups} products={products} />
    </>
  )
}
