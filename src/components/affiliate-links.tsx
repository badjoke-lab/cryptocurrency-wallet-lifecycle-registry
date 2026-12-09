'use client'

import { useCallback } from 'react'

type AffiliateDisplayLink = {
  label: string
  url: string
}

type Props = {
  providerName: string
  disclosureLabel: string
  disclosureNote: string
  links: AffiliateDisplayLink[]
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

export default function AffiliateLinks({ providerName, disclosureLabel, disclosureNote, links }: Props) {
  const track = useCallback(
    (link: AffiliateDisplayLink) => () => {
      if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
        window.gtag('event', 'affiliate_click', {
          affiliate_provider: providerName,
          link_label: link.label,
          link_url: link.url,
          page_path: window.location.pathname,
        })
      }
    },
    [providerName],
  )

  if (!links.length) return null

  return (
    <section className="section affiliate-panel">
      <div className="section-heading">
        <div>
          <p className="kicker">Official store</p>
          <h2>Buy {providerName}</h2>
        </div>
      </div>
      <div className="affiliate-links">
        {links.map((link) => (
          <a
            key={`${link.url}-${link.label}`}
            className="secondary-action"
            href={link.url}
            target="_blank"
            rel="sponsored nofollow noopener noreferrer"
            onClick={track(link)}
          >
            {link.label}
          </a>
        ))}
      </div>
      <p className="affiliate-note">
        <strong>{disclosureLabel}:</strong> {disclosureNote}
      </p>
    </section>
  )
}
