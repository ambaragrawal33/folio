# Local P0 News

Phase 4 is local-only. AI, deployment, spending, main merge and changes to the financial engine are excluded. N01/N02/N03 are approved; engineering and visual verification must pass before review closure.

## Actual sources and rights

Normal mode enables only `federal-reserve`: the official [Board press-release RSS](https://www.federalreserve.gov/feeds/press_all.xml), linked from its [RSS page](https://www.federalreserve.gov/feeds/feeds.htm). The [Board reuse policy](https://www.federalreserve.gov/disclaimer.htm) permits copying/distribution of Board-owned public-domain information unless otherwise indicated, with attribution; third-party material and logos are excluded. The adapter accepts only HTTPS `www.federalreserve.gov/newsevents/pressreleases/` article links and rejects copyright/reuse restriction markers. No logos, images, full article text or linked-page scraping. Coverage is macro/policy releases, not broad company news. This source approval does not establish Yahoo, market-price, commercial-publisher or public-deployment entitlement.

Yahoo, MarketWatch, Investing.com, WSJ and Bloomberg remain disabled. The 11 October 2026 Yahoo candidate returned 404; other feed reachability does not establish storage/display permission. No user news key/account exists. No paid provider, guessed source or silent synthetic fallback.

Explicit existing local fixture/demo modes use original synthetic RSS through the same parser. Normal `folio`/Redis namespace, writable `folio_local_fixture`/isolated cache and read-only `folio_demo` remain separated. Synthetic banners and publication/ingestion dates distinguish these test inputs. They do not prove real coverage.

## Ingestion and storage

`news-ingest` reuses JobService/BullMQ or the existing stateless runner. The payload remains only opaque `runId`, never content/credentials. News has a separate expiring compare-token Redis lease and Mongo generation/deadline fencing around publication; existing retry/timeout/outbox protections remain. No economics, void, projection, portfolio or accounting mutation API is exposed to ingestion.

Local workers admit one idempotent News job per 15-minute slot, checking admission every five minutes; startup checks the current slot. This is separate from the unchanged default-OFF financial `LOCAL_JOB_SCHEDULES`. No production scheduler is configured. Explicit operator `pnpm job:run news-ingest <bounded-key>` runs the same executor with a durable receipt. Feed failures retain prior headlines and record safe status; a later bounded slot can recover. Execution/lease/storage failures use existing bounded retries.

The fixed registry permits six named sources, of which only the Board is enabled in normal mode; synthetic mode has one source. Each request has a five-second timeout, no redirects, conditional ETag/Last-Modified, 256 KiB body cap; XML DTD/entities are rejected. Parse at most 25 of at most 200 items; headline max500, snippet max300 (omit longer snippets, never copy full content), HTTPS links, valid nonfuture dates. Older-than-30-day items are omitted normally. Persist only metadata, publisher ID/name, original URL, canonical dedupe URL, normalized title hash, publication/ingestion/expiry dates, canonical tags and mode. Unique URL/title hashes make repeated ingestion idempotent; first accepted attribution is retained. Bounded housekeeping removes at most100 expired News rows without touching financial history. Expired rows are immediately excluded from reads even before cleanup.

`news_sources` stores validators and safe checked/fetched/error/count metadata. A 304 requires a successful observation under the same content-policy version and changes no article; it retains prior partial status. A new policy version discards obsolete validators and requires a full bounded response. Fresh/stale describes the feed check (stale after15minutes), not market prices or a new publication. Publication date stays visible. Partial/unavailable checks never redate old headlines; raw provider exceptions/XML never enter errors/logs.

## Read contracts and relevance

Authenticated no-store GET `/api/v1/news`: strict view/query/source/owned portfolio/cursor/limit; default20, max30, headline/snippet literal search max100. GET `/api/v1/news/:articleId` returns attributed metadata and current owned relevance only. No user-supplied feed URL, scraping, raw regular expressions or mutation endpoint. Redis read limit60/minute/user+IP fails closed on Redis outage. Unknown/unowned scoped resources use the existing safe404 envelope.

Market orders general permitted news by publication descending, ID ascending. Portfolio requires an actual held canonical instrument tag. For You sorts by count of distinct held matches descending, then publication descending/ID ascending. Current held IDs come from the existing server Decimal replay, never frontend values or another account. Canonical/provider/issuer word boundaries and short-token stoplist reduce false matches; explicit exchange evidence disambiguates duplicate listings. Issuer-only text may legitimately associate both venues and is disclosed as text matching, not exact classification or advice. No sentiment, LLM ranking, guessed sectors or news-derived financial calculation.

Ten-minute signed cursors bind owner/auth version, owned portfolio/revision/held IDs, query/source/view/limit and snapshot time. Tampering, expiry or changed scope requires a fresh first page. Bounded queries prevent per-row HTTP requests. Detail is fetched only for the selected article.

## UI and limitations

Existing shell/DS tokens and Figma News57:335 are reused. Search submits explicitly; requests cancel on navigation; automatic retries/window-focus refetch are disabled. Check latest reloads stored state, not a publisher request. Explicit latest/search/retry invalidates only owned News list/detail caches before returning to the first page; it never refetches a stale cursor or invalidates financial data. Errors retain truthful context and offer explicit first-page retry; pending controls are disabled. View/relevance as-of, publication and feed-check times are distinguished. Selected article focus, named external links and text source-status disclosures preserve accessibility. Light/mobile/tablet are derived, not Figma-approved.

The real-publisher browser smoke is opt-in through `FOLIO_E2E_NEWS_LIVE=1`; CI's repeatable fixture/security tests remain independent of upstream availability. Local phase evidence includes the actual real-feed run. A synthetic pass cannot substitute for that real-data evidence.

Real company-news coverage remains limited by publisher rights; current official feed may yield no owned-instrument matches. This is an honest empty state, not fabricated relevance. Future feed activation requires current feed-specific permission/retention and failure/budget verification. Existing market-data licensing gates and production O02/O04/O06 remain unresolved independently. No claim that the complete Folio master plan or production release is finished.
