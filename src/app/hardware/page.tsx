import Link from 'next/link'
import EntityTable from '../../components/entity-table'
import { entities } from '../../lib/data'
export const metadata={title:'Hardware wallets',alternates:{canonical:'/hardware/'}}
export default function HardwarePage(){const rows=entities.filter(x=>x.wallet_type==='hardware'||x.wallet_type==='hybrid');return <section className="page"><p className="eyebrow">Registry view</p><h1>Hardware wallets</h1><p className="lede">Hardware-first and hybrid wallet systems, with product lineages, support state, incidents, and evidence.</p><p>Buying a device? See the <Link href="/hardware/support-status/">hardware wallet sales &amp; support status</Link> view: the devices still on sale and still supported, latest stable firmware by device, end-of-sale devices, and recorded successors.</p><EntityTable rows={rows}/></section>}
