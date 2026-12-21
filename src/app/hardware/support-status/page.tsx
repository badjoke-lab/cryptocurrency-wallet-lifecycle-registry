import type { Metadata } from 'next'
import Link from 'next/link'
import Chip from '../../../components/chip'
import AffiliateBuyLink from '../../../components/affiliate-buy-link'
import FirmwareTable from '../../../components/firmware-table'
import { affiliateDisclosure, affiliateLinkForProduct } from '../../../lib/affiliates'
import { byEntityId, byProductId, products } from '../../../lib/data'
import { salesTone, statusTone, supportTone } from '../../../lib/ui'
import type { WalletProduct } from '../../../lib/types'
import { pageMetadata } from '../../../lib/metadata'

export const metadata: Metadata = pageMetadata({
  title: 'Hardware wallet sales & support status',
  description:
    'Which hardware wallets are still on sale and still supported, and which are receiving firmware updates: every recorded device in the Wallet Lifecycle Registry, with a still-on-sale-and-supported shortlist, latest stable firmware statistics, end-of-sale devices, recorded successors, and explicit data gaps.',
  path: '/hardware/support-status/',
})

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
  const firmwareDated = devices.filter((device) => device.firmware?.latest_stable_release_date).length
  const firmwareUndated = firmwareRecorded - firmwareDated
  const firmwareUnknown = devices.length - firmwareRecorded
  const firmwareCheckedDates = devices
    .map((device) => device.firmware?.checked_at)
    .filter((date): date is string => Boolean(date))
    .sort()
  const firmwareCheckedEarliest = firmwareCheckedDates[0] ?? '—'
  const firmwareCheckedLatest = firmwareCheckedDates.at(-1) ?? '—'
  const firmwareYearRows = [...devices.reduce((years, device) => {
    const date = device.firmware?.latest_stable_release_date
    if (date) years.set(date.slice(0, 4), (years.get(date.slice(0, 4)) ?? 0) + 1)
    return years
  }, new Map<string, number>()).entries()].sort(([a], [b]) => a.localeCompare(b))
  const firmwareAgeDays = (device: WalletProduct) => {
    const date = device.firmware?.latest_stable_release_date
    if (!date || firmwareCheckedLatest === '—') return null
    const days = (new Date(firmwareCheckedLatest).getTime() - new Date(date).getTime()) / 86_400_000
    return Number.isFinite(days) && days >= 0 ? days : null
  }
  const firmwareWithin90 = devices.filter((device) => {
    const days = firmwareAgeDays(device)
    return days !== null && days <= 90
  }).length
  const firmwareWithinYear = devices.filter((device) => {
    const days = firmwareAgeDays(device)
    return days !== null && days > 90 && days <= 365
  }).length
  const firmwareOverYear = devices.filter((device) => {
    const days = firmwareAgeDays(device)
    return days !== null && days > 365
  }).length
  const makerFirmwareCoverage = makerRows.map(({ rows }) => ({
    recorded: rows.filter((row) => row.firmware?.latest_stable_version).length,
    total: rows.length,
  }))
  const makersFullyRecorded = makerFirmwareCoverage.filter((row) => row.recorded === row.total).length
  const makersPartlyRecorded = makerFirmwareCoverage.filter((row) => row.recorded > 0 && row.recorded < row.total).length
  const makersNotRecorded = makerFirmwareCoverage.filter((row) => row.recorded === 0).length
  const firmwareBySales = (salesStatus: string) => {
    const rows = devices.filter((device) => device.sales_status === salesStatus)
    return { recorded: rows.filter((row) => row.firmware?.latest_stable_version).length, total: rows.length }
  }
  const onSaleFirmware = firmwareBySales('on_sale')
  const endOfSaleFirmware = firmwareBySales('end_of_sale')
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

  const buyableSupported = devices
    .filter((device) => device.sales_status === 'on_sale' && device.support_status === 'supported')
    .sort(
      (a, b) =>
        (byEntityId.get(a.entity_id)?.canonical_name ?? '').localeCompare(byEntityId.get(b.entity_id)?.canonical_name ?? '') ||
        a.product_name.localeCompare(b.product_name),
    )
  const onSaleSupportUnknown = devices.filter(
    (device) => device.sales_status === 'on_sale' && device.support_status !== 'supported',
  ).length
  const supportedNotOnSale = devices.filter(
    (device) => device.support_status === 'supported' && device.sales_status !== 'on_sale',
  ).length
  const buyableFirmwareRecorded = buyableSupported.filter((device) => device.firmware?.latest_stable_version).length
  const buyableFirmwareDated = buyableSupported.filter((device) => device.firmware?.latest_stable_release_date).length
  const buyableWithAffiliate = buyableSupported.filter((device) => affiliateLinkForProduct(device.slug)).length
  const buyableMakers = new Set(buyableSupported.map((device) => device.entity_id)).size

  return (
    <article className="page">
      <p className="eyebrow">Registry view · Hardware</p>
      <h1>Hardware wallet sales &amp; support status</h1>
      <p className="lede">
        Before buying a hardware wallet — new or second-hand — two questions matter: is the device still sold, and is it still
        supported? This page answers both from the reviewed WLR product records: every recorded hardware device, grouped by
        maker, with end-of-sale devices and their recorded successors called out separately.
      </p>
      <p>
        On this page: <a href="#buy-new">still on sale and supported</a> · <a href="#firmware">latest stable firmware by
        device</a> · <a href="#firmware-statistics">firmware statistics</a> ·{' '}
        <a href="#ended">end-of-sale and support-ended devices</a> · <a href="#by-maker">every device by maker</a>.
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

      <section className="section" id="buy-new" aria-labelledby="buy-new-title">
        <div className="section-heading">
          <div>
            <p className="kicker">Buying new</p>
            <h2 id="buy-new-title">Still on sale and still supported</h2>
          </div>
          <p>
            {buyableSupported.length} of the {devices.length} recorded hardware devices, from {buyableMakers} makers, are
            recorded as both on sale and supported — the intersection a buyer of a new device usually wants first. The list
            is alphabetical by maker, then device; it is not a ranking, and every qualifying device is listed whether or
            not an affiliate link exists for it ({buyableWithAffiliate} of the {buyableSupported.length} have one).
          </p>
        </div>
        <p>
          Read the exclusions as gaps, not verdicts: {onSaleSupportUnknown} further devices are recorded as on sale but
          their support state is not yet verified, so they are left out rather than judged unsupported, and{' '}
          {supportedNotOnSale} supported devices are no longer recorded as on sale (several are listed under end-of-sale
          devices below, where a recorded successor may point to a current model). Firmware is recorded for{' '}
          {buyableFirmwareRecorded} of these {buyableSupported.length} devices, with a confirmed release date for{' '}
          {buyableFirmwareDated}; “unknown” firmware below means not yet confirmed from official release information.
          Sales and support states are as last verified on {latestVerified}; always confirm current availability and
          the latest firmware on the maker&apos;s official site before buying.
        </p>
        <p className="affiliate-note">
          <strong>{affiliateDisclosure.label}:</strong> {affiliateDisclosure.note}
        </p>
        <div className="product-grid">
          {buyableSupported.map((device) => {
            const entity = byEntityId.get(device.entity_id)
            const affiliate = affiliateLinkForProduct(device.slug)
            return (
              <div className="product-card" key={device.id}>
                <div className="chip-row">
                  <Chip tone={salesTone(device.sales_status)}>{humanize(device.sales_status)}</Chip>
                  <Chip tone={supportTone(device.support_status)}>{humanize(device.support_status)}</Chip>
                </div>
                <strong>
                  <Link href={`/product/${device.slug}/`}>{device.product_name}</Link>
                </strong>
                <span>
                  {entity ? `${entity.canonical_name} · ` : ''}Launched {device.launch_date ?? 'date not recorded'}
                </span>
                <span>{firmwareLine(device)}</span>
                {affiliate ? (
                  <p>
                    <AffiliateBuyLink
                      providerName={affiliate.program.provider_name}
                      label={affiliate.link.label}
                      url={affiliate.link.url}
                    />
                  </p>
                ) : null}
              </div>
            )
          })}
        </div>
      </section>

      <section className="section" id="firmware" aria-labelledby="firmware-title">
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

      <section className="section" id="firmware-statistics" aria-labelledby="firmware-stats-title">
        <div className="section-heading">
          <div>
            <p className="kicker">Firmware statistics</p>
            <h2 id="firmware-stats-title">How current is the recorded firmware?</h2>
          </div>
          <p>
            Population: the {devices.length} hardware devices recorded in WLR across {makerRows.length} makers. Firmware
            records were last checked between {firmwareCheckedEarliest} and {firmwareCheckedLatest}. These figures describe
            the recorded population only — not every hardware wallet on the market, and not a maker ranking.
          </p>
        </div>
        <dl className="facts">
          <div><dt>Firmware version recorded</dt><dd>{firmwareRecorded} of {devices.length}</dd></div>
          <div><dt>Release date recorded</dt><dd>{firmwareDated} of {devices.length}</dd></div>
          <div><dt>Version recorded, date unknown</dt><dd>{firmwareUndated}</dd></div>
          <div><dt>Firmware unknown</dt><dd>{firmwareUnknown}</dd></div>
          <div><dt>Latest release within 90 days*</dt><dd>{firmwareWithin90} of {firmwareDated} dated</dd></div>
          <div><dt>Latest release 91–365 days ago*</dt><dd>{firmwareWithinYear} of {firmwareDated} dated</dd></div>
          <div><dt>Latest release over a year ago*</dt><dd>{firmwareOverYear} of {firmwareDated} dated</dd></div>
          <div><dt>Makers fully recorded</dt><dd>{makersFullyRecorded} of {makerRows.length}</dd></div>
        </dl>
        <p>
          *Recency is measured from each device&apos;s latest recorded stable release date to {firmwareCheckedLatest}, the
          most recent firmware check date in the registry — not to the day you read this page. Only the {firmwareDated}{' '}
          devices with a recorded release date enter the recency counts; the {firmwareUndated} devices whose version is
          recorded without a confirmed release date and the {firmwareUnknown} devices with no firmware record yet are
          excluded rather than guessed. Counts are per device, so models that share one firmware release are counted once
          for each model: they are not counts of distinct firmware releases.
        </p>
        <p>
          By release year, the {firmwareDated} dated records fall as follows:{' '}
          {firmwareYearRows.map(([year, count]) => `${year}: ${count}`).join(' · ')}. By maker coverage,{' '}
          {makersFullyRecorded} of {makerRows.length} makers have a firmware version recorded for every recorded device,{' '}
          {makersPartlyRecorded} are partly recorded, and {makersNotRecorded} have no device recorded yet. By sales state,
          firmware is recorded for {onSaleFirmware.recorded} of {onSaleFirmware.total} devices still on sale and{' '}
          {endOfSaleFirmware.recorded} of {endOfSaleFirmware.total} end-of-sale devices.
        </p>
        <p>
          An old latest-release date does not by itself mean support has ended: a device may need no further update, or
          its maker may publish release information WLR has not yet confirmed. Read firmware recency together with the
          support status above, and check the official release notes linked in the table before buying or updating a
          device.
        </p>
      </section>

      <section className="section" id="ended" aria-labelledby="ended-title">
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

      <div id="by-maker" />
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
