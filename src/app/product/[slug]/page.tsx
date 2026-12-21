import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Chip from '../../../components/chip'
import Timeline from '../../../components/timeline'
import EvidenceList from '../../../components/evidence-list'
import ProductMaterialConcerns from '../../../components/product-material-concerns'
import IzakayaRelatedRegistryRecords from '../../../components/izakaya-related-registry-records'
import AffiliateLinks from '../../../components/affiliate-links'
import { affiliateDisclosure,affiliateLinkForProduct } from '../../../lib/affiliates'
import { byEntityId,evidenceForProduct,eventsForProduct,isIncident,productBySlug,products,productsForEntity } from '../../../lib/data'
import { humanize,pageMetadata,productDescription,productTitle,supportCommitmentText } from '../../../lib/metadata'
import { SITE_NAME,SITE_URL } from '../../../lib/site'
import { salesTone,statusTone,supportTone } from '../../../lib/ui'

export function generateStaticParams(){return products.map(x=>({slug:x.slug}))}

export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
  const {slug}=await params
  const product=productBySlug(slug)
  if(!product)return {}
  const entity=byEntityId.get(product.entity_id)
  const pathname=`/product/${product.slug}/`
  const keywords=[product.product_name,...(product.aliases??[]),entity?.canonical_name,'cryptocurrency wallet','wallet security','wallet lifecycle',product.product_type==='hardware_device'?'hardware wallet support':undefined,product.firmware?.latest_stable_version?'latest stable firmware':undefined].filter((value):value is string=>Boolean(value))
  return pageMetadata({
    title:productTitle(product),
    description:productDescription(product,eventsForProduct(product.id).filter(isIncident).length),
    path:pathname,
    type:'article',
    keywords,
  })
}

export default async function ProductPage({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params
  const product=productBySlug(slug)
  if(!product){notFound();return null}
  const entity=byEntityId.get(product.entity_id)!
  const rows=eventsForProduct(product.id)
  const sources=evidenceForProduct(product.id)
  const affiliate=affiliateLinkForProduct(product.slug)
  const siblings=productsForEntity(entity.id).filter(x=>x.id!==product.id)
  const pageUrl=`${SITE_URL}/product/${product.slug}/`
  const productJsonLd={
    '@context':'https://schema.org',
    '@type':'Product',
    '@id':`${pageUrl}#product`,
    name:product.product_name,
    description:product.summary,
    url:pageUrl,
    brand:{'@type':'Brand',name:entity.canonical_name},
    category:humanize(product.product_type),
    alternateName:product.aliases?.length?product.aliases:undefined,
    releaseDate:product.launch_date??undefined,
    additionalProperty:[
      ['Lifecycle status',humanize(product.status)],
      ['Sales status',product.sales_status&&product.sales_status!=='unknown'?humanize(product.sales_status):null],
      ['Sales ended',product.sales_end_date],
      ['Support status',product.support_status&&product.support_status!=='unknown'?humanize(product.support_status):null],
      ['Support commitment',supportCommitmentText(product).join(', ')||null],
      ['Discontinued',product.discontinued_date],
      ['Latest stable firmware',product.firmware?.latest_stable_version?`${product.firmware.latest_stable_version}${product.firmware.latest_stable_release_date?` (${product.firmware.latest_stable_release_date})`:''}`:null],
      ['Last verified',product.last_verified_at],
    ].filter((row):row is [string,string]=>Boolean(row[1])).map(([name,value])=>({'@type':'PropertyValue',name,value})),
    sameAs:product.official_url??undefined,
    subjectOf:sources.map((source)=>source.url),
  }
  const breadcrumbJsonLd={
    '@context':'https://schema.org',
    '@type':'BreadcrumbList',
    itemListElement:[
      {'@type':'ListItem',position:1,name:SITE_NAME,item:`${SITE_URL}/`},
      {'@type':'ListItem',position:2,name:entity.canonical_name,item:`${SITE_URL}/wallet/${entity.slug}/`},
      {'@type':'ListItem',position:3,name:product.product_name,item:pageUrl},
    ],
  }
  return <article className="page"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(productJsonLd)}}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumbJsonLd)}}/><p className="eyebrow">Product record · <Link href={`/wallet/${entity.slug}/`}>{entity.canonical_name}</Link></p><div className="title-row"><h1>{product.product_name}</h1><div className="chip-row"><Chip>{humanize(product.product_type)}</Chip><Chip tone={statusTone(product.status)}>{humanize(product.status)}</Chip>{product.sales_status?<Chip tone={salesTone(product.sales_status)}>{humanize(product.sales_status)}</Chip>:null}{product.support_status?<Chip tone={supportTone(product.support_status)}>{humanize(product.support_status)}</Chip>:null}</div></div><p className="lede">{product.summary}</p><dl className="facts"><div><dt>Launch</dt><dd>{product.launch_date??'—'}</dd></div><div><dt>Sales</dt><dd>{product.sales_status?humanize(product.sales_status):'—'}</dd></div><div><dt>Support</dt><dd>{product.support_status?humanize(product.support_status):'—'}</dd></div>{product.sales_end_date?<div><dt>Sales ended</dt><dd>{product.sales_end_date}</dd></div>:null}{product.discontinued_date?<div><dt>Discontinued</dt><dd>{product.discontinued_date}</dd></div>:null}{supportCommitmentText(product).length?<div><dt>Support commitment</dt><dd>{supportCommitmentText(product).join('; ')}</dd></div>:null}<div><dt>Variants</dt><dd>{product.variants?.length?product.variants.join(', '):'—'}</dd></div><div><dt>Confidence</dt><dd>{product.confidence}</dd></div><div><dt>Last verified</dt><dd>{product.last_verified_at}</dd></div></dl><ProductMaterialConcerns product={product} events={rows}/>{product.id==='wlr_prod_000150'?<IzakayaRelatedRegistryRecords/>:null}{affiliate?<AffiliateLinks providerName={affiliate.program.provider_name} disclosureLabel={affiliateDisclosure.label} disclosureNote={affiliateDisclosure.note} links={[{label:affiliate.link.label,url:affiliate.link.url}]}/>:null}{product.product_type==='hardware_device'?<section className="section"><div className="section-heading"><div><p className="kicker">Firmware</p><h2>Latest stable firmware</h2></div></div>{product.firmware?<><dl className="facts"><div><dt>Version</dt><dd>{product.firmware.latest_stable_version??'Unknown'}</dd></div><div><dt>Release date</dt><dd>{product.firmware.latest_stable_release_date??'Unknown'}</dd></div><div><dt>Last checked</dt><dd>{product.firmware.checked_at}</dd></div></dl>{product.firmware.release_notes_url?<p><a className="strong-link" href={product.firmware.release_notes_url} target="_blank" rel="noopener noreferrer">Official release notes</a></p>:null}{product.firmware.notes?<p className="muted">{product.firmware.notes}</p>:null}<p className="muted">Stable releases only; beta and preview builds are not recorded here. An old firmware date alone does not mean support has ended.</p></>:<p className="muted">Unknown — the latest stable firmware has not yet been confirmed from official release information for this device. This does not mean support has ended.</p>}</section>:null}<section className="section"><div className="section-heading"><div><p className="kicker">Lifecycle</p><h2>Product timeline</h2></div></div>{rows.length?<Timeline rows={rows}/>:<p className="muted">No product-specific events in the current seed.</p>}</section><section className="section"><div className="section-heading"><div><p className="kicker">Sources</p><h2>Evidence</h2></div></div><EvidenceList rows={sources}/></section>{siblings.length?<section className="section"><div className="section-heading"><div><p className="kicker">Product family</p><h2>More from {entity.canonical_name}</h2></div></div><div className="product-grid">{siblings.map(p=><Link className="product-card" href={`/product/${p.slug}/`} key={p.id}><div className="chip-row"><Chip>{humanize(p.product_type)}</Chip><Chip tone={statusTone(p.status)}>{humanize(p.status)}</Chip></div><strong>{p.product_name}</strong><span>{p.generation?`Generation ${p.generation} · `: ''}{p.last_verified_at}</span><p>{p.summary}</p></Link>)}</div></section>:null}</article>
}
