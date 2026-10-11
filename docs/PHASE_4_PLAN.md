# Phase 4 — local P0 News

## Authorization and protected baseline — 2026-10-11

The user explicitly authorizes Phase 4 locally, approved For You ordering by distinct currently held canonical instrument matches descending then publishedAt/id, and approved a gated source policy. Yahoo RSS is only a candidate after feed-specific terms AND retention permission are verified. Other unverified publishers remain disabled. Synthetic news is restricted to explicit local/test/demo modes. No scraping, paid provider, AI, sentiment, deployment, main merge or financial-engine change.

Start: clean `codex/phase-3-domain` at local/remote d9b1adf26f1d55a160a8c647784aab0d3c725527; main18223b68caf90235b59fabbfb3924140580d79b6 unchanged. New branch `codex/phase-4-news`. Final domain acceptance and its72-state/144-capture visual gate are APPROVED/CLOSED; earlier pending-review statements are superseded. Master-plan P0 remains incomplete.

## Build order

1. Read-only feed/terms/retention audit; no provider activation merely because an endpoint returns200. Record disabled-source reasons. Verify exact parser dependency engines/types/peers/advisories before adding it; pin, re-resolve full graph.
2. Strict shared contracts and news models: headline, short permitted snippet<=300 characters, original outbound URL, canonical dedupe URL/title hash, publisher/feed provenance, publishedAt, instrument tags, ingestion time, explicit fixture flag. No full text, HTML, images, financial calculations or arbitrary user URLs.
3. Bounded RSS transport/parser: fixed HTTPS allowlist, no arbitrary redirects, timeout/body/item caps, no DTD/entities, conditional GET/304, validated links/dates/text, per-source failure isolation, idempotent URL/title dedupe,30-day retention. Retain last valid observations on failure; distinguish checked/fetched/published times. Never turn failed fetch into fresh content.
4. Reuse local JobService/BullMQ/stateless boundaries for news ingestion with separate news lease, durable attempts/provenance and cancellation/generation guards; no financial mutation. Synthetic local feeds traverse the same parser/ingestion path and never enter normal storage. No production scheduling.
5. Authenticated owned relevance: use existing server-derived current positions; shared article content does not authorize another owner's portfolio. Bounded cursor ordered by relevance count/date/id, bound to query/source/owned-position revision and snapshot time; reject changed scope rather than silently skipping. Market is general; Portfolio contains true canonical matches. Escaped literal search only on permitted headline/snippet; no raw regex/full-text scraping. No semantic sentiment or asset-class inference from words like 'market'.
6. News UI: For You/Market/Portfolio, explicit search/source filters, bounded next-page navigation, selected article and outbound attribution, canonical relevance labels, truthful feed freshness/unavailable/empty/loading/error/retry. Existing DS and shell reused. No publisher/sample content or High relevance labels copied from Figma as runtime data.
7. Unit/integration/security/provider failure tests, real local E2E, strict/OpenAPI/full regression/financial coverage, dependency/Gitleaks/service checks and new focused Dark/derived Light/mobile/tablet visual pack. Approved captures remain unchanged. Stop for Phase4 review; unresolved live-rights gate prevents claiming master Phase4 DONE.

## Figma inspection before UI

Connected read-only get_design_context plus screenshot inspected canonical News57:335 with figma-design-to-code skill. Content57:376; title57:377; tabs57:381–387; search57:388/389; article rows57:390–414; detail57:415–423; demo notice57:424/425. Layout:760px feed,372px detail,24px gap,104px rows with18px inter-row gap;28px title,14px headlines, compact11–13px supporting roles. Existing approved responsive shell/DS roles override literal prototype shell duplication; no new palette/tokens. Settings-selected sidebar prototype bug and static Saturday Open label are not runtime behavior. Publisher examples Reuters/FT/CoinDesk/AMFI/NSE are visual content, not approved feed sources. Light/mobile/tablet/error/empty/focus states are derived and require separate product visual review.

## Pending gates

N03 was subsequently explicitly approved: the official Federal Reserve Board press-release RSS may provide attributed Board-owned headline/snippet/link metadata with 30-day retention under its verified reuse policy. This resolves the initial real-source selection gate for limited macro/policy coverage only. Other publishers remain disabled. Full local-release scope, AI deferral and separate future milestones are recorded in LOCAL_RELEASE_ROADMAP.md.

Publisher terms must explicitly support the intended content handling, including retention. Source selection approval does not grant publisher rights. Public production rights, operational hosting/email/backups remain deferred. Provider-specific financial market gates unchanged. A feed-unavailable or entitlement-unavailable state is truthful engineering behavior, not proof that live headlines acceptance has passed.
