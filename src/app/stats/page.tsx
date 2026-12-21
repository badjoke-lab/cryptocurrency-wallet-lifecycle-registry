import type { Metadata } from 'next'
import Link from 'next/link'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import Chip from '../../components/chip'
import { byEntityId, entities, events, isIncident, products, productsForEntity } from '../../lib/data'
import type { StatBucket, StatCoverage, StatsDocument } from '../../lib/stats-types'
import { salesTone, statusTone, supportTone } from '../../lib/ui'
import './stats.css'
import { pageMetadata } from '../../lib/metadata'

export const metadata: Metadata = pageMetadata({
  title: 'Registry statistics',
  description: 'Deterministic statistics describing reviewed Wallet Lifecycle Registry records, incident history, lifecycle coverage, and data availability, with the wallet and product records behind each status count listed on the page.',
  path: '/stats/',
})

function loadStats(): StatsDocument {
  return JSON.parse(readFileSync(resolve(process.cwd(), 'public', 'data', 'stats.json'), 'utf8')) as StatsDocument
}

function humanize(value: string) {
  if (value === 'not_recorded') return 'Not recorded'
  if (value === 'unknown') return 'Unknown'
  return value.replace(/_/g, ' ')
}

function Coverage({ value }: { value: StatCoverage }) {
  return <span className="stats-coverage"><strong>{value.count}</strong> / {value.denominator} <small>({value.percentage}%)</small></span>
}

function CoverageCard({ label, value, note }: { label: string; value: StatCoverage; note?: string }) {
  return <article className="stats-coverage-card"><p>{label}</p><Coverage value={value} />{note ? <small>{note}</small> : null}</article>
}

function Distribution({ title, rows, impact = false }: { title: string; rows: StatBucket[]; impact?: boolean }) {
  const max = Math.max(1, ...rows.map((row) => row.count))
  return (
    <article className="stats-distribution">
      <h3>{title}</h3>
      <div className="stats-bars">
        {rows.map((row) => (
          <div className={`stats-bar-row${impact ? ` stats-impact-${row.value}` : ''}`} key={row.value}>
            <div className="stats-bar-label"><span>{humanize(row.value)}</span><strong>{row.count} / {row.denominator}</strong></div>
            <div className="stats-bar-track" aria-hidden="true"><span style={{ width: `${(row.count / max) * 100}%` }} /></div>
            <small>{row.percentage}% of reviewed records in this section</small>
          </div>
        ))}
      </div>
    </article>
  )
}

function QualityGroup({ title, values }: { title: string; values: Record<string, StatCoverage | StatBucket[]> }) {
  const coverageRows = Object.entries(values).filter(([, value]) => !Array.isArray(value)) as Array<[string, StatCoverage]>
  const distributions = Object.entries(values).filter(([, value]) => Array.isArray(value)) as Array<[string, StatBucket[]]>
  return (
    <section className="stats-quality-group">
      <h3>{title}</h3>
      <div className="stats-quality-grid">
        {coverageRows.map(([key, value]) => <CoverageCard key={key} label={humanize(key)} value={value} />)}
      </div>
      {distributions.map(([key, value]) => <Distribution key={key} title={humanize(key)} rows={value} />)}
    </section>
  )
}

/**
 * The records behind the status counts.
 *
 * Every distribution above is a count of records, but the page used to link
 * none of them, so a reader could see that two wallets are discontinued and
 * had no way to learn which two. Buckets keep the order stats.json gives them
 * and records run alphabetically inside each bucket, so nothing here is
 * ordered by incident count or by any judgement of importance.
 */
function RecordsBehindCounts({ stats }: { stats: StatsDocument }) {
  const incidentCount = new Map<string, number>()
  for (const event of events) {
    if (isIncident(event)) incidentCount.set(event.entity_id, (incidentCount.get(event.entity_id) ?? 0) + 1)
  }
  const walletBuckets = stats.entities.status.map((bucket) => ({
    bucket,
    rows: entities
      .filter((entity) => entity.status === bucket.value)
      .sort((a, b) => a.canonical_name.localeCompare(b.canonical_name)),
  }))
  const productBuckets = stats.products.status
    .filter((bucket) => bucket.value !== 'active')
    .map((bucket) => ({
      bucket,
      rows: products
        .filter((product) => product.status === bucket.value)
        .sort((a, b) => a.product_name.localeCompare(b.product_name)),
    }))
  const notActive = productBuckets.reduce((sum, { rows }) => sum + rows.length, 0)
  const latestVerified = entities.map((entity) => entity.last_verified_at).filter(Boolean).sort().at(-1) ?? '—'
  const launchRecorded = stats.entities.launch_date

  return (
    <section className="stats-section" id="records" aria-labelledby="records-title">
      <div className="section-heading">
        <div><p className="eyebrow">Drill down</p><h2 id="records-title">The records behind the status counts</h2></div>
        <p>Every wallet counted above, grouped by the same current lifecycle status, plus the products that are not recorded as active.</p>
      </div>
      <p>
        The population is the {stats.registry.entities} reviewed wallet entities and {stats.registry.products}{' '}
        product records in this registry, as last verified on {latestVerified}. WLR covers what it has reviewed,
        not every wallet ever shipped, so these groups are complete for the registry and incomplete for the
        market. Gaps stay visible in the cards: a launch date is recorded for {launchRecorded.count} of{' '}
        {launchRecorded.denominator} wallets, and a wallet with no reviewed incident recorded simply has no
        matching record here. Neither gap is filled in by inference, and neither one changes where a record sits
        in these lists.
      </p>
      <p className="muted">
        {walletBuckets.map(({ bucket, rows }, index) => (
          <span key={bucket.value}>
            {index ? ' · ' : ''}
            <a href={`#records-wallets-${bucket.value}`}>{humanize(bucket.value)} ({rows.length})</a>
          </span>
        ))}
        {' · '}
        <a href="#records-products">products not recorded as active ({notActive})</a>
      </p>

      {walletBuckets.map(({ bucket, rows }) => (
        <section className="stats-record-group" id={`records-wallets-${bucket.value}`} key={bucket.value}>
          <h3>
            Wallets recorded as {humanize(bucket.value)} — {rows.length} of {bucket.denominator}
          </h3>
          <div className="product-grid">
            {rows.map((entity) => {
              const incidents = incidentCount.get(entity.id) ?? 0
              const owned = productsForEntity(entity.id).length
              return (
                <div className="product-card" key={entity.id}>
                  <div className="chip-row">
                    <Chip tone={statusTone(entity.status)}>{humanize(entity.status)}</Chip>
                    <Chip>{humanize(entity.wallet_type)}</Chip>
                  </div>
                  <strong><Link href={`/wallet/${entity.slug}/`}>{entity.canonical_name}</Link></strong>
                  <span>
                    {owned} reviewed {owned === 1 ? 'product' : 'products'} ·{' '}
                    {incidents
                      ? `${incidents} reviewed incident ${incidents === 1 ? 'event' : 'events'}`
                      : 'no reviewed incident recorded'}
                  </span>
                  <span>
                    {entity.launch_date ? `Launched ${entity.launch_date.slice(0, 4)}` : 'Launch date not recorded'}
                    {entity.discontinued_date ? ` · discontinued ${entity.discontinued_date.slice(0, 4)}` : ''}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      ))}

      <section className="stats-record-group" id="records-products">
        <h3>Products not recorded as active — {notActive} of {stats.registry.products}</h3>
        <p>
          The product-status distribution above is mostly active records, which makes the rest easy to lose. These
          are all of them. Limited is not an end-of-life state and is shown as recorded; only the explicit
          deprecation and discontinuation states count toward the lifecycle endpoints further up this page, and a
          service shutdown on its own still does not. The full product index lives on the{' '}
          <Link href="/hardware/#products">hardware</Link> and <Link href="/software/#products">software</Link>{' '}
          views, and <Link href="/compare/#hardware-devices">compare</Link> lists every hardware device with its
          sales and support state.
        </p>
        {productBuckets.map(({ bucket, rows }) => (
          <section className="stats-record-group" id={`records-products-${bucket.value}`} key={bucket.value}>
            <h4>{humanize(bucket.value)} — {rows.length} of {bucket.denominator}</h4>
            <div className="product-grid">
              {rows.map((product) => {
                const maker = byEntityId.get(product.entity_id)
                return (
                  <div className="product-card" key={product.id}>
                    <div className="chip-row">
                      <Chip tone={statusTone(product.status)}>{humanize(product.status)}</Chip>
                      {product.sales_status ? <Chip tone={salesTone(product.sales_status)}>{humanize(product.sales_status)}</Chip> : null}
                      {product.support_status ? <Chip tone={supportTone(product.support_status)}>{humanize(product.support_status)}</Chip> : null}
                    </div>
                    <strong><Link href={`/product/${product.slug}/`}>{product.product_name}</Link></strong>
                    <span>
                      {maker ? <Link href={`/wallet/${maker.slug}/`}>{maker.canonical_name}</Link> : 'Maker not recorded'}
                      {` · ${humanize(product.product_type)}`}
                    </span>
                    <span>
                      {product.launch_date ? `Launched ${product.launch_date.slice(0, 4)}` : 'Launch date not recorded'}
                      {product.sales_end_date ? ` · sales ended ${product.sales_end_date}` : ''}
                      {product.discontinued_date ? ` · discontinued ${product.discontinued_date}` : ''}
                    </span>
                  </div>
                )
              })}
            </div>
          </section>
        ))}
      </section>
    </section>
  )
}


export default function StatsPage() {
  const stats = loadStats()
  const lifespan = stats.eol_lifecycle.exact_product_lifespan

  return (
    <main className="shell page stats-page">
      <section className="hero-panel stats-hero">
        <p className="kicker">Deterministic registry summary</p>
        <h1>Registry statistics</h1>
        <p className="lede">Counts and coverage ratios describe reviewed WLR records. They are not wallet rankings, safety scores, recommendations, market-share estimates, or vendor-performance grades.</p>
        <a className="text-action" href="/data/stats.json">Open machine-readable stats.json</a>
      </section>

      <section className="stats-section">
        <div className="section-heading"><div><p className="eyebrow">Registry scope</p><h2>Current reviewed corpus</h2></div><p>Canonical record totals plus the central incident/remediation/EOL classifications.</p></div>
        <div className="stats-totals">
          <article><strong>{stats.registry.entities}</strong><span>Wallet entities</span></article>
          <article><strong>{stats.registry.products}</strong><span>Products</span></article>
          <article><strong>{stats.registry.events}</strong><span>Events</span></article>
          <article><strong>{stats.registry.evidence}</strong><span>Evidence</span></article>
          <article><strong>{stats.registry.incident_events}</strong><span>Reviewed incidents</span></article>
          <article><strong>{stats.registry.remediation_events}</strong><span>Recorded remediation events</span></article>
          <article><strong>{stats.registry.eol_events}</strong><span>Explicit EOL/deprecation events</span></article>
        </div>
      </section>

      <section className="stats-section">
        <div className="section-heading"><div><p className="eyebrow">Wallet records</p><h2>Entity distributions</h2></div><p>Distributions are over reviewed WLR entities, not the wallet market.</p></div>
        <div className="stats-grid-2">
          <Distribution title="Wallet type" rows={stats.entities.wallet_type} />
          <Distribution title="Current lifecycle status" rows={stats.entities.status} />
          <Distribution title="Confidence" rows={stats.entities.confidence} />
          <Distribution title="Custody model" rows={stats.entities.custody_model} />
        </div>
        <div className="stats-quality-grid stats-inline-coverage">
          <CoverageCard label="Launch date recorded" value={stats.entities.launch_date} />
        </div>
        <Distribution title="Launch-date precision among dated entities" rows={stats.entities.launch_precision} />
      </section>

      <section className="stats-section">
        <div className="section-heading"><div><p className="eyebrow">Product records</p><h2>Product and support coverage</h2></div><p>Support and sales states remain product-specific. For hardware devices, see the <a href="/hardware/support-status/">sales &amp; support status by maker</a> view.</p></div>
        <div className="stats-grid-2">
          <Distribution title="Product type" rows={stats.products.product_type} />
          <Distribution title="Product status" rows={stats.products.status} />
          <Distribution title="Support status" rows={stats.products.support_status} />
          <Distribution title="Sales status" rows={stats.products.sales_status} />
          <Distribution title="Confidence" rows={stats.products.confidence} />
          <Distribution title="Launch-date precision" rows={stats.products.launch_precision} />
        </div>
        <div className="stats-quality-grid stats-inline-coverage">
          <CoverageCard label="Launch date recorded" value={stats.products.launch_date} />
          <CoverageCard label="Support commitment recorded" value={stats.products.support_commitment} />
          <CoverageCard label="Explicit lineage participation" value={stats.products.lineage_participation} />
        </div>
      </section>

      <section className="stats-section">
        <div className="section-heading"><div><p className="eyebrow">Reviewed incident history</p><h2>Incident distributions</h2></div><p>Incident counts are historical registry coverage, not wallet risk scores.</p></div>
        <div className="stats-grid-2">
          <Distribution title="Incident year" rows={stats.incidents.by_year} />
          <Distribution title="Incident event type" rows={stats.incidents.event_type} />
          <Distribution title="Impact level" rows={stats.incidents.impact_level} impact />
          <Distribution title="Security scope" rows={stats.incidents.security_scope} />
          <Distribution title="Funds affected" rows={stats.incidents.funds_affected} />
          <Distribution title="Confidence" rows={stats.incidents.confidence} />
        </div>
        <div className="stats-quality-grid stats-inline-coverage">
          <CoverageCard label="CVE recorded" value={stats.incidents.cve} />
          <CoverageCard label="Affected-version information" value={stats.incidents.affected_version_info} />
          <CoverageCard label="Fixed-version information inside incident record" value={stats.incidents.fixed_version_info_inside_incident} />
        </div>
      </section>

      <section className="stats-section">
        <div className="section-heading"><div><p className="eyebrow">Recorded remediation</p><h2>Patch / response information</h2></div><p>Remediation events are counted only from the central reviewed taxonomy.</p></div>
        <div className="stats-grid-2">
          <Distribution title="Remediation year" rows={stats.remediation.by_year} />
          <Distribution title="Remediation event type" rows={stats.remediation.event_type} />
          <Distribution title="Confidence" rows={stats.remediation.confidence} />
        </div>
        <div className="stats-quality-grid stats-inline-coverage">
          <CoverageCard label="Fixed versions recorded" value={stats.remediation.fixed_versions} />
          <CoverageCard label="Affected product reference" value={stats.remediation.affected_product_reference} />
          <CoverageCard label="User actions recorded" value={stats.remediation.user_actions_required} />
        </div>
        <aside className="stats-unavailable">
          <strong>Patch-response duration: unavailable</strong>
          <p>{stats.remediation.patch_response_duration.reason}. WLR does not pair incident and remediation events by nearby dates, shared products, matching versions, or other inferred relationships.</p>
        </aside>
      </section>

      <section className="stats-section">
        <div className="section-heading"><div><p className="eyebrow">EOL / lifecycle</p><h2>Recorded lifecycle endpoints</h2></div><p>Service shutdown alone is not counted as wallet or product EOL.</p></div>
        <div className="stats-grid-2">
          <Distribution title="EOL/deprecation year" rows={stats.eol_lifecycle.by_year} />
          <Distribution title="EOL/deprecation event type" rows={stats.eol_lifecycle.event_type} />
        </div>
        <div className="stats-quality-grid stats-inline-coverage">
          <CoverageCard label="Entity discontinued date" value={stats.eol_lifecycle.entity_discontinued_date} />
          <CoverageCard label="Entity EOL/deprecated current status" value={stats.eol_lifecycle.entity_eol_status} />
          <CoverageCard label="Product discontinued date" value={stats.eol_lifecycle.product_discontinued_date} />
          <CoverageCard label="Product sales-end date" value={stats.eol_lifecycle.product_sales_end_date} />
          <CoverageCard label="Product EOL/deprecated current status" value={stats.eol_lifecycle.product_eol_status} />
        </div>
        <aside className="stats-unavailable">
          <strong>Exact product lifespan distribution: {lifespan.distribution_status === 'available' ? 'available' : 'not published'}</strong>
          <p>{lifespan.eligible_count} product records currently meet the exact day-level launch-to-discontinued eligibility rule. Partial/approximate dates and sales-end dates are not converted into synthetic product lifespans.</p>
          {lifespan.distribution ? <p>Eligible subset: min {lifespan.distribution.minimum_days} days · median {lifespan.distribution.median_days} days · max {lifespan.distribution.maximum_days} days.</p> : null}
        </aside>
      </section>

      <section className="stats-section">
        <div className="section-heading"><div><p className="eyebrow">Data-quality coverage</p><h2>What the registry has recorded</h2></div><p>Coverage ratios expose missing data; they are not grades.</p></div>
        <div className="stats-quality-sections">
          <QualityGroup title="Entity coverage" values={stats.data_quality.entities} />
          <QualityGroup title="Product coverage" values={stats.data_quality.products} />
          <QualityGroup title="Event coverage" values={stats.data_quality.events} />
          <QualityGroup title="Evidence coverage" values={stats.data_quality.evidence} />
        </div>
      </section>

      <RecordsBehindCounts stats={stats} />

      <section className="stats-methodology">
        <p className="eyebrow">Interpretation</p>
        <p>{stats.interpretation}</p>
        <p>Generated from: {stats.generated_from.join(', ')}. Canonical JSON remains the authority; <code>/data/stats.json</code> is a deterministic derived view.</p>
      </section>
    </main>
  )
}
