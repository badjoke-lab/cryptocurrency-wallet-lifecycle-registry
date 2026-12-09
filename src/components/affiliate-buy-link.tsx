'use client'

import { useCallback } from 'react'

type Props = {
  providerName: string
  label: string
  url: string
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

export default function AffiliateBuyLink({ providerName, label, url }: Props) {
  const track = useCallback(() => {
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('event', 'affiliate_click', {
        affiliate_provider: providerName,
        link_label: label,
        link_url: url,
        page_path: window.location.pathname,
      })
    }
  }, [providerName, label, url])

  return (
    <a
      className="strong-link"
      href={url}
      target="_blank"
      rel="sponsored nofollow noopener noreferrer"
      onClick={track}
    >
      {label}
    </a>
  )
}
