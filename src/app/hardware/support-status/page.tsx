import type { Metadata } from 'next'
import Link from 'next/link'
import Chip from '../../../components/chip'
import AffiliateBuyLink from '../../../components/affiliate-buy-link'
import FirmwareTable from '../../../components/firmware-table'
import { affiliateDisclosure, affiliateLinkForProduct } from '../../../lib/affiliates'
import { byEntityId, byProductId, products } from '../../../lib/data'
import { salesTone, statusTone, supportTone } from '../../../lib/ui'
import type { WalletProduct } from '../../../lib/types'

export const metadata: Metadata = {
  title: 'Hardware wallet sales & support status | WLR',
  description:
    'Which recorded hardware wallets are still on sale and still supported: every hardware device in the Wallet Lifecycle Registry, grouped by maker, with end-of-sale devices, recorded successors, and explicit data gaps.',
  alternates: { canonical: '/hardware/support-status/' },
}

const DAY_DATE = /^\d{4}-\d{2}-\d{2}$/

function humanize(value?: string | null) {
  if (!value) return 'Not recorded'
  return value.replace(/_/g, ' ')
}

function yearsBetween(start: string, end: string) {
  const days = (new Date(end).getTime() - new Date(start).getTime()) / 86_400_000
  if (!Number.isFinite(days) || days < 0) return null
  return (days / 365.25).toFixed(1)
}

function firmwareLine(device: WalletProduct) {
  const fw = device.firmware
  if (!fw) return 'Latest stable firmware: unknown (not yet checked)'
  const version = fw.latest_stable_version ?? 'unknown'
  const date = fw.latest_stable_release_date ?? 'release date unknown'
  return `Latest stable firmware: ${version} · ${date} · checked ${fw.checked_at}`
}

function isEnded(product: WalletProduct) {
  return product.sales_status === 'end_of_sale' || product.support_status === 'ended' || product.status === 'discontinued'
}

export default function HardwareSupportStatusPage() {
  const devices = products.filter((product) => product.product_type === 'hardware_device')
  const makers = new Map<string, WalletProduct[]>()
  for (const device of devices) {
    const rows = makers.get(device.entity_id) ?? []
    rows.push(device)
    makers.set(device.entity_id, rows)
  }
  const makerRows = [...makers.entries()]
    .map(([entityId, rows]) => ({
      entity: byEntityId.get(entityId),
      rows: [...rows].sort((a, b) => (a.launch_date ?? '9999').localeCompare(b.launch_date ?? '9999') || a.product_name.localeCompare(b.product_name)),
    }))
    .filter((row) => row.entity)
    .sort((a, b) => (a.entity?.canonical_name ?? '').localeCompare(b.entity?.canonical_name ?? ''))

  const onSale = devices.filter((device) => device.sales_status === 'on_sale').length
  const endOfSale = devices.filter((device) => device.sales_status === 'end_of_sale').length
  const salesUnknown = devices.length - onSale - endOfSale
  const supported = devices.filter((device) => device.support_status === 'supported').length
  const supportEnded = devices.filter((device) => device.support_status === 'ended').length
  const supportUnknown = devices.filter((device) => !device.support_status || device.support_status === 'unknown').length
  const launchRecorded = devices.filter((device) => device.launch_date).length
  const salesEndRecorded = devices.filter((device) => device.sales_end_date).length
  const discontinuedRecorded = devices.filter((device) => device.discontinued_date).length
  const withSuccessor = devices.filter((device) => device.successor_product_id).length
  const latestVerified = devices.map((device) => device.last_verified_at).filter(Boolean).sort().at(-1) ?? '—'
  const ended = devices.filter(isEnded)
  const firmwareRecorded = devices.filter((device) => device.firmware?.latest_stable_version).length
  const firmwareRows = devices.map((device) => ({
    id: device.id,
    slug: device.slug,
    productName: device.product_name,
    makerName: byEntityId.get(device.entity_id)?.canonical_name ?? 'Unknown',
    version: device.firmware?.latest_stable_version ?? null,
    releaseDate: device.firmware?.latest_stable_release_date ?? null,
    releaseNotesUrl: device.firmware?.release_notes_url ?? null,
    checkedAt: device.firmware?.checked_at ?? null,
  }))

  return (
    <article className="page">
      <p className="eyebrow">Registry view · Hardware</p>
      <h1>Hardware wallet sales &amp; support status</h1>
      <p className="lede">
        Before buying a hardware wallet — new or second-hand — two questions matter: is the device still sold, and is it still
        supported? This page answers both from the reviewed WLR product records: every recorded hardware device, grouped by
        maker, with end-of-sale devices and their recorded successors called out separately.
      </p>

      <section className="section" aria-labelledby="scope-title">
        <div className="section-heading">
          <div>
            <p className="kicker">Scope &amp; how to read these numbers</p>
            <h2 id="scope-title">Reviewed registry records, not the whole market</h2>
          </div>
        </div>
        <p>
          The population is the {devices.length} products recorded as <code>hardware_device</code> in the Wallet Lifecycle
          Registry, across {makerRows.length} makers, as last verified on {latestVerified}. WLR is a reviewed registry, not a
          census of every hardware wallet ever sold: a device missing here is unrecorded, not nonexistent, and shares on this
          page are shares of the recorded population, not market share. Makers and devices are listed alphabetically; inclusion
          and ordering are never influenced by affiliate relationships or any other payment.
        </p>
        <p>
          Gaps are shown, not hidden. A launch date is recorded for {launchRecorded} of {devices.length} devices (some only to
          year precision), an exact sales-end date for only {salesEndRecorded}, and a discontinued date for only{' '}
          {discontinuedRecorded}. Support status is unrecorded or unknown for {supportUnknown} devices, so “unknown” below means
          the registry has not verified the state — it does not mean support has ended. Because so few devices have both an exact
          launch date and an exact end date, WLR does not publish a support-length statistic on this page; the dates themselves
          are shown per device instead.
        </p>
      </section>

      <p className="affiliate-note">
        <strong>{affiliateDisclosure.label}:</strong> {affiliateDisclosure.note}
      </p>

      <dl className="facts">
        <div><dt>Hardware devices recorded</dt><dd>{devices.length}</dd></div>
        <div><dt>Still on sale</dt><dd>{onSale}</dd></div>
        <div><dt>End of sale</dt><dd>{endOfSale}</dd></div>
        <div><dt>Sales state unknown / n/a</dt><dd>{salesUnknown}</dd></div>
        <div><dt>Support confirmed</dt><dd>{supported}</dd></div>
        <div><dt>Support ended</dt><dd>{supportEnded}</dd></div>
        <div><dt>Support unknown</dt><dd>{supportUnknown}</dd></div>
        <div><dt>With a recorded successor</dt><dd>{withSuccessor}</dd></div>
        <div><dt>Firmware version recorded</dt><dd>{firmwareRecorded} of {devices.length}</dd></div>
      </dl>

      <section className="section" aria-labelledby="firmware-title">
        <div className="section-heading">
          <div>
            <p className="kicker">Firmware</p>
            <h2 id="firmware-title">Latest stable firmware by device</h2>
          </div>
          <p>
            The latest stable (non-beta) firmware version and release date confirmed from official release notes, with the
            date WLR last checked. Coverage starts with makers whose official release information is readily available and
            expands gradually: {firmwareRecorded} of {devices.length} recorded devices have a firmware version recorded so
            far. “Unknown” means not yet confirmed from official information — it does not mean support has ended, and an
            old firmware date alone is never treated as evidence that support has ended.
          </p>
        </div>
        <FirmwareTable rows={firmwareRows} />
      </section>

      <section className="section" aria-labelledby="ended-title">
        <div className="section-heading">
          <div>
            <p className="kicker">Check before you buy used</p>
            <h2 id="ended-title">End-of-sale and support-ended devices</h2>
          </div>
          <p>
            {ended.length} recorded devices are end of sale, support-ended, or discontinued. An end-of-sale device can still be
            supported — check both states, and the recorded successor, before buying one second-hand.
          </p>
        </div>
        <div className="product-grid">
          {ended.map((device) => {
            const entity = byEntityId.get(device.entity_id)
            const successor = device.successor_product_id ? byProductId.get(device.successor_product_id) : undefined
            const span =
              device.launch_date && device.sales_end_date && DAY_DATE.test(device.launch_date) && DAY_DATE.test(device.sales_end_date)
                ? yearsBetween(device.launch_date, device.sales_end_date)
                : null
            return (
              <div className="product-card" key={device.id}>
                <div className="chip-row">
                  <Chip tone={statusTone(device.status)}>{humanize(device.status)}</Chip>
                  {device.sales_status ? <Chip tone={salesTone(device.sales_status)}>{humanize(device.sales_status)}</Chip> : null}
                  {device.support_status ? <Chip tone={supportTone(device.support_status)}>{humanize(device.support_status)}</Chip> : null}
                </div>
                <strong>
                  <Link href={`/product/${device.slug}/`}>{device.product_name}</Link>
                </strong>
                <span>
                  {entity ? `${entity.canonical_name} · ` : ''}Launched {device.launch_date ?? 'date not recorded'}
                  {device.sales_end_date ? ` · Sales ended ${device.sales_end_date}` : ''}
                  {device.discontinued_date ? ` · Discontinued ${device.discontinued_date}` : ''}
                  {span ? ` · ${span} years on sale` : ''}
                </span>
                <p>
                  {successor ? (
                    <>Recorded successor: <Link href={`/product/${successor.slug}/`}>{successor.product_name}</Link>.</>
                  ) : (
                    'No successor is recorded for this device in the registry.'
                  )}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {makerRows.map(({ entity, rows }) => (
        <section className="section" key={entity!.id} aria-labelledby={`maker-${entity!.slug}`}>
          <div className="section-heading">
            <div>
              <p className="kicker">Maker</p>
              <h2 id={`maker-${entity!.slug}`}>
                <Link href={`/wallet/${entity!.slug}/`}>{entity!.canonical_name}</Link>
              </h2>
            </div>
            <p>
              {rows.filter((row) => row.sales_status === 'on_sale').length} of {rows.length} recorded devices on sale ·{' '}
              {rows.filter((row) => row.support_status === 'supported').length} with support confirmed
            </p>
          </div>
          <div className="product-grid">
            {rows.map((device) => {
              const successor = device.successor_product_id ? byProductId.get(device.successor_product_id) : undefined
              const commitments =
                device.support_commitment && typeof device.support_commitment === 'object'
                  ? Object.entries(device.support_commitment).filter(([, value]) => typeof value === 'string' || typeof value === 'number')
                  : []
              return (
                <div className="product-card" key={device.id}>
                  <div className="chip-row">
                    <Chip tone={statusTone(device.status)}>{humanize(device.status)}</Chip>
                    {device.sales_status ? <Chip tone={salesTone(device.sales_status)}>{humanize(device.sales_status)}</Chip> : null}
                    {device.support_status ? <Chip tone={supportTone(device.support_status)}>{humanize(device.support_status)}</Chip> : null}
                  </div>
                  <strong>
                    <Link href={`/product/${device.slug}/`}>{device.product_name}</Link>
                  </strong>
                  <span>
                    Launched {device.launch_date ?? 'date not recorded'}
                    {device.generation ? ` · Generation ${device.generation}` : ''}
                    {device.sales_end_date ? ` · Sales ended ${device.sales_end_date}` : ''}
                  </span>
                  <span>{firmwareLine(device)}</span>
                  {(() => {
                    const affiliate = affiliateLinkForProduct(device.slug)
                    return affiliate ? (
                      <p>
                        <AffiliateBuyLink providerName={affiliate.program.provider_name} label={affiliate.link.label} url={affiliate.link.url} />
                      </p>
                    ) : null
                  })()}
                  {commitments.length ? (
                    <p>{commitments.map(([key, value]) => `${humanize(key)}: ${value}`).join(' · ')}</p>
                  ) : null}
                  {successor ? (
                    <p>Recorded successor: <Link href={`/product/${successor.slug}/`}>{successor.product_name}</Link></p>
                  ) : null}
                </div>
              )
            })}
          </div>
        </section>
      ))}

      <section className="section" aria-labelledby="method-title">
        <div className="section-heading">
          <div>
            <p className="kicker">Methodology</p>
            <h2 id="method-title">How this page is built</h2>
          </div>
        </div>
        <p>
          Every figure on this page is computed at build time from the canonical product records in{' '}
          <code>data/products.json</code> — nothing is hand-counted. Sales and support states are product-specific and
          evidence-backed; see the <Link href="/methodology/">methodology</Link> for status semantics and the{' '}
          <Link href="/stats/">registry statistics</Link> for corpus-wide coverage, including why exact product lifespans are
          only published for the small subset of records with day-level launch and discontinued dates.
        </p>
      </section>
    </article>
  )
}
