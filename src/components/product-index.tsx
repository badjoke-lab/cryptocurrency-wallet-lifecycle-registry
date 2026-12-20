import Link from 'next/link'
import Chip from './chip'
import { productsForEntity } from '../lib/data'
import { statusTone } from '../lib/ui'
import type { WalletEntity } from '../lib/types'

const TYPE_LABELS: Record<string, string> = {
  hardware_device: 'Hardware devices',
  mobile_app: 'Mobile apps',
  browser_extension: 'Browser extensions',
  desktop_app: 'Desktop apps',
  multi_platform_app: 'Multi-platform apps',
  companion_app: 'Companion apps',
  web_app: 'Web apps',
  embedded_wallet: 'Embedded wallets',
  mpc_wallet: 'MPC wallets',
  smart_contract_wallet: 'Smart-contract wallets',
  other: 'Other products',
}

const typeLabel = (type: string) =>
  TYPE_LABELS[type] ?? type.replace(/_/g, ' ').replace(/^./, (c: string) => c.toUpperCase())

const year = (date?: string | null) => (date && /^\d{4}/.test(date) ? date.slice(0, 4) : null)

/**
 * Complete server-rendered product index for a registry view.
 *
 * The entity table above it links wallets only, so without this section most
 * product records are reachable solely through their wallet page and no
 * listing page links them at all. Products follow their wallet's registry
 * view, which is why a hardware maker's companion app sits with hardware.
 */
export default function ProductIndex({
  rows,
  heading,
  note,
}: {
  rows: WalletEntity[]
  heading: string
  note: string
}) {
  const entries = rows.flatMap((entity) =>
    productsForEntity(entity.id).map((product) => ({ entity, product })),
  )
  const groups = [...new Set(entries.map(({ product }) => product.product_type))]
    .map((type) => ({
      type,
      label: typeLabel(type),
      items: entries
        .filter(({ product }) => product.product_type === type)
        .sort((a, b) => a.product.product_name.localeCompare(b.product.product_name)),
    }))
    .sort((a, b) => b.items.length - a.items.length || a.label.localeCompare(b.label))

  return (
    <section className="section" id="products">
      <div className="section-heading">
        <div>
          <p className="kicker">Product index</p>
          <h2>{heading}</h2>
        </div>
        <p>
          {entries.length} product records for the {rows.length} wallets in this view, grouped by
          recorded product type. {note} Counts describe what this registry covers, not the whole
          market, and a missing launch year means the date is not recorded here.
        </p>
      </div>
      <p className="muted">
        {groups.map((group, index) => (
          <span key={group.type}>
            {index ? ' · ' : ''}
            <a href={`#products-${group.type}`}>
              {group.label} ({group.items.length})
            </a>
          </span>
        ))}
      </p>
      {groups.map((group) => (
        <section className="section" id={`products-${group.type}`} key={group.type}>
          <div className="section-heading">
            <div>
              <p className="kicker">{group.items.length} records</p>
              <h3>{group.label}</h3>
            </div>
          </div>
          <div className="product-grid">
            {group.items.map(({ entity, product }) => {
              const launched = year(product.launch_date)
              const ended = year(product.discontinued_date)
              return (
                <Link className="product-card" href={`/product/${product.slug}/`} key={product.id}>
                  <div className="chip-row">
                    <Chip tone={statusTone(product.status)}>{product.status}</Chip>
                  </div>
                  <strong>{product.product_name}</strong>
                  <span>
                    {entity.canonical_name}
                    {launched ? ` · launched ${launched}` : ''}
                    {ended ? ` · discontinued ${ended}` : ''}
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
      ))}
    </section>
  )
}
