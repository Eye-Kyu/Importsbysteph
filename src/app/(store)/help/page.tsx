import { getSettings } from '@/lib/settings'
import { ksh } from '@/lib/format'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Delivery zones, sales policy & authenticity' }

export default async function Help() {
  const s = await getSettings()
  const cutoff = s.sameDayCutoffHour > 12 ? `${s.sameDayCutoffHour - 12} pm` : `${s.sameDayCutoffHour} am`
  const sections = [
    {
      id: 'delivery',
      t: 'Delivery',
      b: (
        <>
          <p>Order by {cutoff} (Monday to Saturday) for same-day delivery within Nairobi. Find your area below — the fee is added at checkout.</p>
          <ul className="mt-4 flex flex-col divide-y divide-line border-y border-line">
            {s.delivery.map((d) => (
              <li key={d.id} className="flex justify-between gap-4 py-3">
                <span>
                  {d.title} <span className="text-muted">— {d.sub}</span>
                </span>
                <span>{d.fee ? ksh(d.fee) : 'Free'}</span>
              </li>
            ))}
          </ul>
        </>
      ),
    },
    {
      id: 'returns',
      t: 'All sales are final',
      b: (
        <p>
          We don’t accept returns or exchanges. Lip products can’t be resold once they leave us, for hygiene, so every sale is final. Not sure of a shade? Take the Lip Match quiz, check the swatches on each product page, or WhatsApp Steph a selfie in natural light before you order. If anything arrives damaged, send us a photo the same day and we’ll replace it.
        </p>
      ),
    },
    { id: 'shades', t: 'Finding your shade', b: <p>Every product page has a shade guide, and the Lip Match quiz matches you in 60 seconds. Still torn? Send Steph a selfie in natural light on WhatsApp and she’ll pick for you.</p> },
    { id: 'authenticity', t: '100% authentic', b: <p>Everything we sell is imported from authorised sellers, sealed, and stored away from heat and sunlight. We never sell testers or decants.</p> },
  ]
  return (
    <div className="container-lux max-w-3xl pb-24 pt-10 md:pt-16">
      <h1 className="mb-12 font-display text-[clamp(44px,8vw,80px)] leading-[0.95]">
        Good to <em>know</em>
      </h1>
      <div className="flex flex-col gap-14">
        {sections.map((x) => (
          <section key={x.id} id={x.id} className="scroll-mt-28">
            <h2 className="mb-4 font-display text-3xl">{x.t}</h2>
            <div className="leading-relaxed text-muted [&_span.text-muted]:text-muted [&_li]:text-ink">{x.b}</div>
            {x.id === 'delivery' && s.boutiqueAddress && (
              <p className="mt-4 text-sm text-muted">
                Pick-up point: <span className="text-ink">{s.boutiqueAddress}</span>
                {s.openingHours ? ` · ${s.openingHours}` : ''}
              </p>
            )}
          </section>
        ))}
      </div>
    </div>
  )
}
