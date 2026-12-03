import { PageHead } from '@/components/admin/AdminShell'
import { SettingsForm } from '@/components/admin/SettingsForm'
import { getSettings } from '@/lib/settings'

export default async function Settings() {
  const s = await getSettings()
  return (
    <>
      <PageHead title="Settings" sub="Delivery fees, cut-off times and the details shown across the store." />
      <SettingsForm s={s} />
    </>
  )
}
