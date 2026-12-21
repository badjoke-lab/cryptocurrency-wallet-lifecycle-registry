import type { Metadata } from 'next'
import Link from 'next/link'
import AffiliateBuyLink from '../../components/affiliate-buy-link'
import Chip from '../../components/chip'
import { affiliateDisclosure, affiliateLinkForProduct } from '../../lib/affiliates'
import { compareWallets } from '../../lib/compare'
import { byEntityId, products } from '../../lib/data'
import { salesTone, statusTone, supportTone } from '../../lib/ui'
import CompareClient from './compare-client'
import './compare.css'
import { pageMetadata } from '../../lib/metadata'

export const metadata: Metadata = pageMetadata({
  title: 'Compare wallet lifecycle records',
  description: 'Compare reviewed cryptocurrency wallet lifecycle, security, remediation, product support, and EOL facts without rankings or recommendations. Every recorded wallet and hardware device is also listed here with its sales and support state.',
  path: '/compare/',
})

function humanize(value?: string | null) {
  if (!value) return 'Not recorded'
  return value.replace(/_/g, ' ')
}

/**
 * Static index under the comparison workspace.
 *
 * The workspace itself only renders records after a reader picks wallets, so
 * the generated page used to link no wallet, no product and no purchase route
 * at all. That left a reader who arrived with a device in mind with nothing to
 * open, and left crawlers nothing to follow. Everything below is rendered at
 * build time from the same canonical records the workspace reads.
 *
 * Ordering follows the compare specification: alphabetical by canonical name,
 * never by support state, incident count, popularity or whether a purchase
 * link exists. Devices without an affiliate link stay in the same list, in the
 * same place, with the absence stated on the card.
 */
function StaticCompareIndex() {
  const devices = products
    .filter((product) => product.product_type === 'hardware_device')
    .sort(
      (a, b) =>
        (byEntityId.get(a.entity_id)?.canonical_name ?? '').localeCompare(
          byEntityId.get(b.entity_id)?.canonical_name ?? '',
        ) || a.product_name.localeCompare(b.product_name),
    )
  const onSale = devices.filter((device) => device.sales_status === 'on_sale')
  const onSaleWithLink = onSale.filter((device) => affiliateLinkForProduct(device.slug))
  const makers = new Set(devices.map((device) => device.entity_id)).size
  const firmwareRecorded = devices.filter((device) => device.firmware?.latest_stable_version).length
  const latestVerified = devices.map((device) => device.last_verified_at).filter(Boolean).sort().at(-1) ?? '—'

  return (
    <>
      <section className="section compare-index" id="hardware-devices" aria-labelledby="hardware-devices-title">
        <div className="section-heading">
          <div>
            <p className="kicker">Start from a device</p>
            <h2 id="hardware-devices-title">Every recorded hardware device</h2>
          </div>
          <p>
            All {devices.length} hardware devices in this registry, from {makers} makers, with the sales and
            support state recorded for each one. Open the product record for its full history, or start a
            comparison from its maker.
          </p>
        </div>
        <p>
          The list runs alphabetically by maker, then device. It is not a ranking and it does not move a device
          up or down for its support state, its incident history, or whether anyone pays this registry when a
          reader buys one. {onSale.length} of the {devices.length} devices are recorded as on sale, and{' '}
          {onSaleWithLink.length} of those {onSale.length} have an affiliate purchase link; the other{' '}
          {onSale.length - onSaleWithLink.length} are listed here in exactly the same way, with the missing link
          stated rather than the device dropped. A purchase link appears only where the device is recorded as on
          sale and an active programme covers it, so a discontinued model never carries one even when its maker
          has a programme. Firmware is recorded for {firmwareRecorded} of the {devices.length} devices, and
          states are as last verified on {latestVerified} — confirm current availability and firmware on the
          maker&apos;s official site before buying. For the narrower question of what is still sold and still
          supported, see <Link href="/hardware/support-status/">hardware wallet sales &amp; support status</Link>.
        </p>
        <p className="affiliate-note">
          <strong>{affiliateDisclosure.label}:</strong> {affiliateDisclosure.note}
        </p>
        <div className="product-grid compare-device-grid">
          {devices.map((device) => {
            const maker = byEntityId.get(device.entity_id)
            const affiliate =
              device.sales_status === 'on_sale' ? affiliateLinkForProduct(device.slug) : undefined
            const firmware = device.firmware?.latest_stable_version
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
                  {maker ? <Link href={`/wallet/${maker.slug}/`}>{maker.canonical_name}</Link> : 'Maker not recorded'}
                  {device.launch_date ? ` · launched ${device.launch_date.slice(0, 4)}` : ' · launch date not recorded'}
                  {device.discontinued_date ? ` · discontinued ${device.discontinued_date.slice(0, 4)}` : ''}
                </span>
                <span>
                  {firmware
                    ? `Latest stable firmware ${firmware}${device.firmware?.latest_stable_release_date ? ` · ${device.firmware.latest_stable_release_date}` : ' · release date not recorded'}`
                    : 'Latest stable firmware not yet confirmed from official release information'}
                </span>
                {affiliate ? (
                  <p className="compare-buy-link">
                    <AffiliateBuyLink
                      providerName={affiliate.program.provider_name}
                      label={affiliate.link.label}
                      url={affiliate.link.url}
                    />
                  </p>
                ) : (
                  <p className="compare-no-buy-link">
                    {device.sales_status === 'on_sale'
                      ? 'No affiliate purchase link for this device. Buy it from the maker directly if you choose it.'
                      : 'No purchase link: this device is not recorded as on sale.'}
                  </p>
                )}
                {maker ? (
                  <span>
                    <Link href={`/compare/?wallet=${maker.slug}`}>Compare {maker.canonical_name} with another wallet →</Link>
                  </span>
                ) : null}
              </div>
            )
          })}
        </div>
      </section>

      <section className="section compare-index" id="all-wallets" aria-labelledby="all-wallets-title">
        <div className="section-heading">
          <div>
            <p className="kicker">Start from a wallet</p>
            <h2 id="all-wallets-title">Every wallet you can compare</h2>
          </div>
          <p>
            The {compareWallets.length} reviewed wallet records the workspace above accepts, alphabetically by
            canonical name. Each one opens its own record, or starts a comparison with that wallet already
            selected.
          </p>
        </div>
        <p>
          Incident counts here describe what this registry has reviewed, nothing more. A wallet with no reviewed
          incident recorded has no matching record in WLR; that is a statement about coverage, not a claim that
          nothing ever happened to it, and the counts do not order this list.
        </p>
        <div className="product-grid">
          {compareWallets.map((wallet) => (
            <div className="product-card" key={wallet.id}>
              <div className="chip-row">
                <Chip tone={statusTone(wallet.status)}>{humanize(wallet.status)}</Chip>
                <Chip>{humanize(wallet.walletType)}</Chip>
              </div>
              <strong>
                <Link href={`/wallet/${wallet.slug}/`}>{wallet.name}</Link>
              </strong>
              <span>
                {wallet.products.length} reviewed {wallet.products.length === 1 ? 'product' : 'products'} ·{' '}
                {wallet.incidents.length
                  ? `${wallet.incidents.length} reviewed incident ${wallet.incidents.length === 1 ? 'event' : 'events'}`
                  : 'no reviewed incident recorded'}
                {wallet.launchDate ? ` · launched ${wallet.launchDate.slice(0, 4)}` : ''}
              </span>
              <span>
                <Link href={`/compare/?wallet=${wallet.slug}`}>Start a comparison with {wallet.name} →</Link>
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

export default function ComparePage() {
  return (
    <main className="shell page compare-page">
      <section className="hero-panel compare-hero">
        <p className="kicker">Deterministic historical comparison</p>
        <h1>Compare wallet records</h1>
        <p className="lede">
          Place reviewed lifecycle, security, remediation, and product-support facts side by side. Compare does not score wallets, choose a winner, or infer safety from missing records.
        </p>
        <p>
          Not sure what to pick yet? Browse <a href="#hardware-devices">every recorded hardware device</a> with
          its sales and support state, or <a href="#all-wallets">every wallet you can compare</a>, and start from
          the record itself.
        </p>
      </section>
      <CompareClient wallets={compareWallets} />
      <StaticCompareIndex />
    </main>
  )
}
