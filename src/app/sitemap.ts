import type { MetadataRoute } from 'next'
import { entities, products } from '../lib/data'
import { SITE_URL } from '../lib/site'

export const dynamic = 'force-static'

function toLastModified(date: string): Date | undefined {
  const parsed = new Date(date)
  return Number.isNaN(parsed.getTime()) ? undefined : parsed
}

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['', '/hardware', '/hardware/support-status', '/software', '/incidents', '/compare', '/stats', '/methodology', '/about', '/support']
  return [
    ...paths.map((path) => ({ url: `${SITE_URL}${path}/` })),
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
