import type { Metadata } from 'next'
import { SITE_NAME, SITE_SHORT_NAME } from './site'
import type { WalletEntity, WalletProduct } from './types'

export const OG_IMAGE = {
  url: '/og/wlr-og.png',
  width: 1200,
  height: 630,
  alt: `${SITE_NAME} — historical registry of cryptocurrency wallets`,
  type: 'image/png',
}

/** Recorded enum values as words, so "end of sale" is searchable text rather than "end_of_sale". */
export function humanize(value?: string | null) {
  if (!value) return ''
  return String(value).replace(/_/g, ' ')
}

/**
 * One place that builds a page's canonical, Open Graph and Twitter metadata.
 * Next.js inherits the layout's openGraph/twitter objects whole when a page
 * does not set its own, which is why every static page used to share the home
 * page's title, description and URL, and why every record shared the home
 * page's Twitter title.
 */
export function pageMetadata({
  title,
  description,
  path,
  type = 'website',
  keywords,
}: {
  title: string
  description: string
  path: string
  type?: 'website' | 'article'
  keywords?: string[]
}): Metadata {
  const socialTitle = `${title} | ${SITE_SHORT_NAME}`
  return {
    title,
    description,
    alternates: { canonical: path },
    keywords,
    openGraph: {
      type,
      title: socialTitle,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: 'en_US',
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [OG_IMAGE.url],
    },
  }
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

/** Support commitments as recorded, e.g. "critical security updates until at least 2036". */
export function supportCommitmentText(product: WalletProduct) {
  if (!product.support_commitment || typeof product.support_commitment !== 'object') return []
  return Object.entries(product.support_commitment)
    .filter(([, value]) => typeof value === 'string' || typeof value === 'number')
    .map(([key, value]) => `${humanize(key)} ${value}`)
}

/**
 * A product's search description leads with the recorded facts a reader is
 * actually looking for — is it still sold, is it still supported, what is the
 * latest stable firmware, were there incidents — and only then gives the
 * editorial summary. The summary alone used to be the whole description, so
 * "Trezor Model T" offered a search engine nothing but "Trezor hardware
 * wallet generation that introduced a touchscreen."
 *
 * Unknown and not-applicable values are omitted rather than stated, and no
 * status is inferred: every clause comes from a recorded field.
 */
export function productDescription(product: WalletProduct, incidentCount: number) {
  const facts: string[] = []
  if (product.status && product.status !== 'active') {
    facts.push(`recorded as ${humanize(product.status)}${product.discontinued_date ? ` since ${product.discontinued_date}` : ''}`)
  }
  if (product.sales_status === 'on_sale') facts.push('on sale')
  if (product.sales_status === 'end_of_sale') {
    facts.push(`end of sale${product.sales_end_date ? ` since ${product.sales_end_date}` : ''}`)
  }
  if (product.support_status === 'supported') {
    const commitments = supportCommitmentText(product)
    facts.push(commitments.length ? `still supported (${commitments.join(', ')})` : 'still supported')
  }
  if (product.support_status === 'ended') facts.push('support ended')
  if (product.support_status === 'maintenance' || product.support_status === 'security_only') {
    facts.push(`${humanize(product.support_status)} support`)
  }
  if (!facts.length && product.status) facts.push(`recorded as ${humanize(product.status)}`)
  if (product.launch_date) facts.push(`launched ${product.launch_date.slice(0, 4)}`)
  const firmware = product.firmware
  if (firmware?.latest_stable_version) {
    facts.push(
      `latest stable firmware ${firmware.latest_stable_version}${firmware.latest_stable_release_date ? ` (${firmware.latest_stable_release_date})` : ''}`,
    )
  }
  if (incidentCount) facts.push(`${plural(incidentCount, 'recorded security incident', 'recorded security incidents')}`)
  return `${product.product_name}: ${facts.join('; ')}. ${product.summary}`
}

export function productTitle(product: WalletProduct) {
  return product.product_type === 'hardware_device'
    ? `${product.product_name} — sales, support and firmware`
    : `${product.product_name} lifecycle`
}

/** Same treatment for a wallet: recorded status and what the dossier holds, then the summary. */
export function walletDescription(
  entity: WalletEntity,
  counts: { products: number; incidents: number; events: number; evidence: number },
) {
  const facts: string[] = [
    `recorded as ${humanize(entity.status)}${entity.discontinued_date ? ` since ${entity.discontinued_date}` : ''}`,
  ]
  if (counts.products) facts.push(plural(counts.products, 'product record', 'product records'))
  if (counts.incidents) facts.push(plural(counts.incidents, 'recorded security incident', 'recorded security incidents'))
  else if (counts.events) facts.push(plural(counts.events, 'lifecycle event', 'lifecycle events'))
  if (counts.evidence) facts.push(plural(counts.evidence, 'evidence record', 'evidence records'))
  return `${entity.canonical_name}: ${facts.join('; ')}. ${entity.summary}`
}

export function walletTitle(entity: WalletEntity, incidentCount: number) {
  return incidentCount
    ? `${entity.canonical_name} wallet history, products and incidents`
    : `${entity.canonical_name} wallet history`
}
