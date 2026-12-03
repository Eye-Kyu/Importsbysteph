export function campaignStatus(c: { published: boolean; startsAt: Date; endsAt: Date }) {
  const now = Date.now()
  if (!c.published) return 'DRAFT'
  if (c.endsAt.getTime() < now) return 'ENDED'
  if (c.startsAt.getTime() > now) return 'SCHEDULED'
  return 'LIVE'
}
