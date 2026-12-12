import type { MetadataRoute } from 'next'
import { entities, events, products } from '../lib/data'
import { SITE_URL } from '../lib/site'

export const dynamic = 'force-static'

function toLastModified(date: string): Date | undefined {
  const parsed = new Date(date)
  return Number.isNaN(parsed.getTime()) ? undefined : parsed
}

function latestDate(dates: Array<string | null | undefined>): Date | undefined {
  const valid = dates.filter(
    (date): date is string => typeof date === 'string' && !Number.isNaN(new Date(date).getTime()),
  )
  if (valid.length === 0) return undefined
  return toLastModified(valid.sort().at(-1) as string)
}

export default function sitemap(): MetadataRoute.Sitemap {
  const entitiesModified = latestDate(entities.map((entity) => entity.last_verified_at))
  const productsModified = latestDate(products.map((product) => product.last_verified_at))
  const incidentsModified = latestDate(events.map((event) => event.event_date))
  const registryModified = latestDate([
    entitiesModified?.toISOString(),
    productsModified?.toISOString(),
    incidentsModified?.toISOString(),
  ])

  // Static routes whose content is derived from registry data carry the
  // latest underlying data date. Purely editorial pages (methodology,
  // about, support) intentionally keep no lastmod rather than a
  // fabricated freshness date.
  const paths: Array<{ path: string; lastModified?: Date }> = [
    { path: '', lastModified: registryModified },
    { path: '/hardware', lastModified: productsModified },
    { path: '/hardware/support-status', lastModified: productsModified },
    { path: '/software', lastModified: entitiesModified },
    { path: '/incidents', lastModified: incidentsModified },
    { path: '/compare', lastModified: registryModified },
    { path: '/stats', lastModified: registryModified },
    { path: '/methodology' },
    { path: '/about' },
    { path: '/support' },
  ]
  return [
    ...paths.map(({ path, lastModified }) => {
      const entry: MetadataRoute.Sitemap[number] = { url: `${SITE_URL}${path}/` }
      if (lastModified) entry.lastModified = lastModified
      return entry
    }),
    ...entities.map((entity) => {
      const entry: MetadataRoute.Sitemap[number] = { url: `${SITE_URL}/wallet/${entity.slug}/` }
      const modified = toLastModified(entity.last_verified_at)
      if (modified) entry.lastModified = modified
      return entry
    }),
    ...products.map((product) => {
      const entry: MetadataRoute.Sitemap[number] = { url: `${SITE_URL}/product/${product.slug}/` }
      const modified = toLastModified(product.last_verified_at)
      if (modified) entry.lastModified = modified
      return entry
    }),
  ]
}
