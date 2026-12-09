'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'

export type FirmwareRow = {
  id: string
  slug: string
  productName: string
  makerName: string
  version: string | null
  releaseDate: string | null
  releaseNotesUrl: string | null
  checkedAt: string | null
}

export default function FirmwareTable({ rows }: { rows: FirmwareRow[] }) {
  const [direction, setDirection] = useState<'desc' | 'asc'>('desc')
  const sorted = useMemo(() => {
    return [...rows].sort((a, b) => {
      if (!a.releaseDate && !b.releaseDate) return a.productName.localeCompare(b.productName)
      if (!a.releaseDate) return 1
      if (!b.releaseDate) return -1
      const cmp = a.releaseDate.localeCompare(b.releaseDate)
      return (direction === 'desc' ? -cmp : cmp) || a.productName.localeCompare(b.productName)
    })
  }, [rows, direction])

  return (
    <div>
      <p>
        <button
          type="button"
          onClick={() => setDirection(direction === 'desc' ? 'asc' : 'desc')}
          aria-label={`Sort by latest firmware release date, currently ${direction === 'desc' ? 'newest first' : 'oldest first'}`}
          style={{ minHeight: 34, padding: '0 10px', border: '1px solid var(--line-strong)', background: 'transparent', fontSize: 11, fontWeight: 700 }}
        >
          Sort by firmware release date: {direction === 'desc' ? 'newest first' : 'oldest first'}
        </button>
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Device</th>
              <th>Maker</th>
              <th>Latest stable firmware</th>
              <th>Release date</th>
              <th>Release notes</th>
              <th>Last checked</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={row.id}>
                <td><Link className="strong-link" href={`/product/${row.slug}/`}>{row.productName}</Link></td>
                <td>{row.makerName}</td>
                <td>{row.version ?? 'Unknown'}</td>
                <td>{row.releaseDate ?? 'Unknown'}</td>
                <td>{row.releaseNotesUrl ? <a className="strong-link" href={row.releaseNotesUrl} target="_blank" rel="noopener noreferrer">Official release notes</a> : 'Unknown'}</td>
                <td>{row.checkedAt ?? 'Not yet checked'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
