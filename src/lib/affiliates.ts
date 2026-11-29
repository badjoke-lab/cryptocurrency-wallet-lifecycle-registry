import rawAffiliates from '../../config/affiliates.json'

export type AffiliateLink = {
  label: string
  url: string
}

export type AffiliateProductLink = AffiliateLink & {
  product_slug: string
}

export type AffiliateProgram = {
  id: string
  provider_name: string
  network: string
  status: string
  entity_slug: string
  store: AffiliateLink | null
  products: AffiliateProductLink[]
}

export type AffiliateProgramMatch = {
  program: AffiliateProgram
  link: AffiliateProductLink
}

export const affiliateDisclosure = rawAffiliates.disclosure

export const affiliatePrograms = rawAffiliates.programs as AffiliateProgram[]

const activePrograms = affiliatePrograms.filter((program) => program.status === 'active')

export function affiliateLinkForProduct(productSlug: string): AffiliateProgramMatch | undefined {
  for (const program of activePrograms) {
    const link = program.products.find((entry) => entry.product_slug === productSlug)
    if (link) return { program, link }
  }
  return undefined
}

export function affiliateProgramForEntity(entitySlug: string): AffiliateProgram | undefined {
  return activePrograms.find((program) => program.entity_slug === entitySlug)
}
