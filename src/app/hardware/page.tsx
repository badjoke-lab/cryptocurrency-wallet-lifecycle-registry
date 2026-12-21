import type { Metadata } from 'next'
import Link from 'next/link'
import EntityTable from '../../components/entity-table'
import ProductIndex from '../../components/product-index'
import { entities, productsForEntity } from '../../lib/data'
import { pageMetadata } from '../../lib/metadata'

const rows = entities.filter((x) => x.wallet_type === 'hardware' || x.wallet_type === 'hybrid')
const productCount = rows.reduce((total, entity) => total + productsForEntity(entity.id).length, 0)

export const metadata: Metadata = pageMetadata({
  title: 'Hardware wallets',
  description: `Historical registry of ${rows.length} hardware and hybrid cryptocurrency wallet makers and their ${productCount} product records, with product lineages, support state, incidents, and evidence.`,
  path: '/hardware/',
})

export default function HardwarePage() {
  return (
    <section className="page">
      <p className="eyebrow">Registry view</p>
      <h1>Hardware wallets</h1>
      <p className="lede">
        Hardware-first and hybrid wallet systems, with product lineages, support state, incidents,
        and evidence.
      </p>
      <p>
        Buying a device? See the{' '}
        <Link href="/hardware/support-status/">hardware wallet sales &amp; support status</Link>{' '}
        view: the devices still on sale and still supported, latest stable firmware by device,
        end-of-sale devices, and recorded successors.
      </p>
      <EntityTable rows={rows} />
      <ProductIndex
        rows={rows}
        heading="Every hardware and hybrid wallet product"
        note="Products follow their maker, so a device maker's companion app appears here rather than with software wallets. For sales and support state by device, use the support-status view linked above."
      />
    </section>
  )
}
