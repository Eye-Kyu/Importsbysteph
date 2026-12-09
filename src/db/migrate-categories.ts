// Run after `drizzle-kit push`: npm run db:categories (also runs on every Vercel build; safe to repeat).
import { ensureCategories } from './default-categories'

ensureCategories()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
