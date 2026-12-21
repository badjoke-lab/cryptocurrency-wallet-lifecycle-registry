import type { Metadata } from 'next'
import EntityTable from '../../components/entity-table'
import ProductIndex from '../../components/product-index'
import { entities, productsForEntity } from '../../lib/data'
import { pageMetadata } from '../../lib/metadata'

const rows = entities.filter((x) => ['software', 'smart_contract', 'mpc_threshold'].includes(x.wallet_type))
const productCount = rows.reduce((total, entity) => total + productsForEntity(entity.id).length, 0)

export const metadata: Metadata = pageMetadata({
  title: 'Software wallets',
  description: `${rows.length} software, smart-contract, and MPC crypto wallets with ${productCount} product records: mobile apps, browser extensions, and desktop apps, discontinued ones included.`,
  path: '/software/',
})

export default function SoftwarePage() {
  return (
    <section className="page">
      <p className="eyebrow">Registry view</p>
      <h1>Software wallets</h1>
      <p className="lede">
        Software, smart-contract, and MPC wallets tracked as historical products rather than
        recommendation scores.
      </p>
      <EntityTable rows={rows} />
      <ProductIndex
        rows={rows}
        heading="Every software wallet product"
        note="Deprecated, limited, discontinued, and dead products stay in the index with their recorded status, because this is a historical registry rather than a list of current recommendations."
      />
    </section>
  )
}
