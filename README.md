# Wallet Lifecycle Registry

**Historical registry of cryptocurrency wallets.**

Wallet Lifecycle Registry (WLR) is an evidence-backed historical registry of hardware, software, smart-contract, MPC/threshold, and hybrid cryptocurrency wallets. It tracks wallet entities, concrete products, lifecycle changes, security incidents, vulnerabilities, fixes, migrations, and supporting evidence.

WLR is **not** a wallet ranking or recommendation service. Incident counts are historical facts, not safety scores.

**Live site: [wlr.badjoke-lab.com](https://wlr.badjoke-lab.com/)**

## Start here

- [Hardware support status](https://wlr.badjoke-lab.com/hardware/support-status/) — every recorded hardware device by maker, with sales state, support state, the latest recorded stable firmware version and its release date, and recorded successors. Check this before buying a used device: it also lists which devices are still on sale and still supported.
- [Compare wallets](https://wlr.badjoke-lab.com/compare/) — side-by-side recorded facts for selected wallets and products, without scores or rankings.
- [Incidents](https://wlr.badjoke-lab.com/incidents/) — security incidents, vulnerabilities, fixes, and their evidence.
- [Registry statistics](https://wlr.badjoke-lab.com/stats/) — coverage and lifecycle statistics, each stating its recorded scope and denominator.
- [Hardware wallets](https://wlr.badjoke-lab.com/hardware/) and [software wallets](https://wlr.badjoke-lab.com/software/) — browse the registry by form factor.
- [Methodology](https://wlr.badjoke-lab.com/methodology/) — inclusion rules, evidence standards, and how unknown values are handled.

WLR is part of the Crypto Registry Network (CRN), operated by badjoke-lab: [Historical Exchange Index](https://hei.badjoke-lab.com/), [Stable or Gone](https://www.stableorgone.com/), [Bridge Incident Registry](https://bir.badjoke-lab.com/), [Crypto Yield Archive](https://cya.badjoke-lab.com/), [Crypto Card Lifecycle Registry](https://cclr.badjoke-lab.com/), and updates on [Bluesky](https://bsky.app/profile/cryptoregnet.bsky.social).

## Current registry state

Canonical data on `main` as of 2026-12-18. The live site regenerates its statistics from canonical data at build time, so [the statistics page](https://wlr.badjoke-lab.com/stats/) is the current figure if this list lags.

- 112 wallet entities
- 168 products, including 49 hardware devices
- 295 lifecycle/security events
- 656 evidence records
- latest recorded stable firmware for 42 of the 49 hardware devices; the rest are shown as unknown rather than inferred
- CYA-derived editorial registry UI adapted to a black palette
- semantic status and incident-severity colors
- searchable wallet and incident views
- wallet/product metadata and structured data
- static Next.js export for Cloudflare Pages

The original 25-entity v0 seed is complete and has expanded through reviewed product-lineage, lifecycle, incident, remediation, and evidence-depth work. Further growth is reviewed against record depth, lifecycle coverage, evidence quality, and product-boundary clarity rather than adding wallets only to increase the entity count.

Coverage values are generated from canonical data and change as the registry grows. Unknown launch, support, sales, custody, or lifecycle values are preserved rather than inferred from successor products, store absence, firmware finality, marketing language, or upgrade paths. For the current machine-readable corpus totals, use the live [stats JSON](https://wlr.badjoke-lab.com/data/stats.json), which the build regenerates from canonical data (the copy committed under `public/data/` can lag); for completeness gaps, run the coverage audit described below.

## Canonical data

```text
data/entities.json
data/products.json
data/events.json
data/evidence.json
```

Only those four files are public record authority. Proposed additions live under `data-staging/candidates/` and are never promoted automatically.

## Record growth

```text
candidate → research/normalize → validate → human review → canonical PR → manual merge
```

Candidate bundles use the same row schemas as canonical records. The validator checks ID/slug/identity collisions, cross-file references, and evidence coverage before a candidate can be considered for promotion.

See `docs/operations/RECORD_GROWTH_POLICY.md`.

## Coverage audit

```bash
npm run coverage:audit
npm run coverage:json
```

The coverage audit reports mechanical completeness indicators such as product, event, evidence, launch-date, support-status, and security-event coverage per entity. It does **not** calculate wallet safety, quality, trust, or recommendation scores. Thin history is a research-priority signal only.

CI fails only on structural coverage failures such as a canonical entity with zero products or zero evidence; historically thin records are reported for follow-up rather than rejected automatically.

## Public routes

```text
/
/hardware/
/hardware/support-status/
/software/
/incidents/
/compare/
/stats/
/wallet/[slug]/
/product/[slug]/
/methodology/
/about/
/support/
```

The [statistics page](https://wlr.badjoke-lab.com/stats/) summarizes registry coverage, and the [hardware support status page](https://wlr.badjoke-lab.com/hardware/support-status/) lists every recorded hardware device by maker, with its sales and support state, end-of-sale devices, and recorded successors.

## Validation

```bash
python3 -m pip install -r requirements.txt
npm install
npm run validate:records
npm run validate:candidates
npm run test:candidates
npm run check:staging-boundary
npm run coverage:audit
npm run build
```

## Deployment

WLR follows the static-export pattern used by Historical Exchange Index:

- Next.js / React / TypeScript
- `output: 'export'`
- Cloudflare Pages output: `out`
- production hostname: `https://wlr.badjoke-lab.com`

Cloudflare publication is an independent operational gate; candidate research and canonical review do not depend on deployment availability. The repository's production verification workflow checks the deployed custom-domain relationship transport and canonical XRPH Wallet human/machine routes.

## Support

Until WLR-specific donation addresses are assigned, the Support page temporarily uses the current HEI donation addresses. Support does not influence inclusion, status, incident severity, evidence standards, or wording.
