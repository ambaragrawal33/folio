# Folio architecture and milestone plan

## Local public landing route - 31 October 2026

App routes `/` to a lazy-loaded standalone LandingPage before rendering the authenticated shell. Existing `/auth/*`, `/privacy`, protected `/dashboard` and other owned app routes retain their security boundaries. Existing session bootstrap is reused; marketing content does not fetch anonymous business data. Account actions target the actual registration/login forms, and login retains its existing owned-dashboard redirect. Authenticated landing visitors have an explicit dashboard action; app/auth logo links return home. The illustrative showcase contains no private data or invented price values. Landing CSS is scoped Dark and leaves saved app theme untouched. Native SVG/CSS plus cleaned-up IntersectionObserver/passive requestAnimationFrame effects provide motion without new dependencies or financial/backend changes. [Behavior and verification](LANDING_PAGE.md).

## Observed portfolio-value chart - 30 October 2026

The Dashboard now selects Total portfolio or an individual owned asset. Authenticated owned GET/strict empty POST `/portfolios/:portfolioId/value-history` provide/capture only existing server-computed valuation strings. POST uses Origin/CSRF, existing throttling, user write serialization and financial-revision revalidation; it changes no economic record, projection or financial revision. Bounded Mongo `portfolio_value_history` stores actual observations (including null gaps, source/as-of/status/fixture metadata), at most once per minute plus revision changes. Retention: 90 days, 4,000 readings and 8 MiB serialized budget; dormant documents use TTL. Responses sample <=400 observations without hiding missing intervals. Privacy erasure/export and empty-only deletion include the new metadata. GET remains read-only. Visible-page minute capture is separate from existing live valuation delivery; transient live points are already-valued server readings, never client arithmetic. Currency is historical accounting currency; no present-day FX restatement. No historical backfill, performance return engine or production scheduler was introduced. See [details](DASHBOARD_VALUE_CHART.md).

## India date and owned Tax workspace — 27 October 2026

`indiaDate` is optional immutable metadata on new economic records, with a validated India-midnight ordering anchor and corresponding exchange-date FX cutoff. Existing exact-time requests/records remain compatible. The user-facing entry has one Date. Preview/receipt/append revalidate the same fields.

Authenticated no-store `GET /api/v1/tax?year=2026` reads a snapshot of all owned portfolios/economics/voids/tax settings, bounded to5,000 records/100 assets, then scoped canonical metadata/current quotes. Existing replay emits a read-only FIFO consumption trace; tax costs follow the same consumed units and residuals. Frontend formats Decimal strings. No second FIFO, tax job or financial mutation.

Strict `PUT /api/v1/tax/profile` uses CSRF/Origin/JSON/throttling, owned annotation checks, canonical category validation, optimistic version, user write guard and Mongo transaction. `tax_profiles` is unique by user/year; JSON account export and transactional account erasure include it. Tax settings do not affect immutable records, portfolio financial revision, accounting FX or deletion eligibility. Live frames invalidate active Tax queries at most once per5 seconds; no new polling engine. [Rules, boundaries and measured evidence](INDIA_TAX.md).

## Active portfolios and live display — 27 October 2026

Explicit user authorization adds separate named portfolios and active selection, superseding the old single-only product boundary. Existing `{userId,key}` uniqueness and user-write transaction guard support immutable UUID creation receipts and a10-portfolio cap without rewriting existing records. Every financial operation still receives an owned portfolio ID; first-portfolio, rename, empty-only deletion, preview, idempotency and privacy erasure retain their safety boundaries.

Local provider WebSockets feed an ephemeral, capability-gated shared quote pool. An authenticated owned SSE snapshot captures accepted quotes once, invokes the existing Decimal valuation engine with those same observations and attaches server-calculated display currency amounts. Current reference FX is distinct from historical ledger FX. No stream writes economics, projections or provider observations. Browser caches update together, with cancellation, bounded reconnect, stale states and reduced-motion rolling digits. [Exact flow, security/lifecycle limits and evidence](LIVE_PORTFOLIO.md). No new dependency, production topology, public redistribution or US-provider authorization.

## Local market discovery extension — 26 October 2026

Authenticated discovery obtains metadata from enabled local Upstox/Coinbase adapters and insert-only admits verified identities without changing existing canonical records/economics. NSE ETF data supplies independent fund classification. Provider discriminators add `upstox`/`coinbase`; old aliases remain. Bounded escaped DB filtering replaces whole-catalogue dependency. Canonical read-only market GET adds optional strict Decimal-string metrics/provenance. Coinbase public market access is local opt-in; no private account/order API is used. No engine, account model, job retention entitlement, production topology or public redistribution change. [Details/evidence](ASSET_EXPLORER.md).

## Local read-only Upstox and market exploration — 2026-10-23

[LOCAL_UPSTOX.md](LOCAL_UPSTOX.md) defines the opt-in normal API credential overlay, five verified ISIN/venue mappings, request/cache bounds and unchanged provider/fixture/production gates. `LiveMarketGateway` delegates those identities to `UpstoxProvider`; other providers retain their own capabilities. Existing durable observations additionally check their source's display permission, so changing a selected adapter never unlocks observations from a different unentitled source. No Upstox Mongo observation or close retention is enabled.

`GET /api/v1/instruments/:instrumentId/market` is an authenticated/shared-canonical read, not an owned financial read: it returns instrument/nullable quote/daily history/check time and no portfolio/account/economics. Authentication, no-store, strict empty query and existing Redis read limits apply. Unknown IDs are rejected before provider calls. Existing Asset Detail remains owned and retains its combined lots/activity contract. No financial calculations move to React.

Frontend `/markets` discovery and `/markets/:instrumentId` detail reuse canonical selection and the existing DS. Global search opens market exploration, and transaction entry stays explicit. A reusable daily chart renders only returned points, using existing Decimal coordinate formatting plus native keyboard inspection. Dashboard allocation renders exact backend weights; partial allocation stays unavailable. All financial replay/append/preview/ownership logic remains authoritative and unchanged.

## Priority 6 single-default management — 2026-10-06

[Exact contracts, concurrency and privacy boundary](PORTFOLIO_MANAGEMENT.md). Owned read-only management GET plus strict PATCH/DELETE; independent metadata managementVersion preserves financial revision/preview rules. The existing transactional user guard serializes management with append/void/default creation, refresh admission and privacy erasure. Any original economic/void/projection state or financial sequence/revision/lock/dirty timestamp blocks deletion, including sold/voided history. Ordinary removal deletes only the empty portfolio row and writes a durable owned deletion receipt/audit; no economic cascade or automatic replacement. Stable SHA256 payload comparison and UUID scope allow matching retries after restart or replacement, with changed payload409 and unknown/unowned404.

Privacy export includes safe receipt IDs/times in JSON/CSV; account erasure separately removes owned receipts/history under the existing transaction. Shared canonical/market history and prior owned operational job history remain. Management eligibility has at most four fixed indexed domain lookups in a consistent snapshot, no per-record request/provider call/FIFO reimplementation. UI reuses Settings controls, removes only deleted-ID cache, and uses the existing explicit first-portfolio creation path. Unexpected or mis-scoped responses never claim success. No multi-portfolio, News/AI, provider activation or production operations.

## Priority5 local refresh boundary — 2026-10-06

Job status has its own cache boundary: terminal status reused30seconds; pending status rechecked on mount with action disabled while fetching. Financial writes invalidate financial queries without redundant job-status reads. The existing read/write limiter caps are unchanged. Actual execution claims and broker lock retries are distinct; exhaustion before claim records zero executions.

Priorities1–4 CLOSED / APPROVED. Priority5 adds the [bounded local JobRunner](LOCAL_JOBS.md): durable Mongo outbox/attempt generations, BullMQ opaque-ID queue, compare-token Redis leases, stateless CLI/protected local HTTP, separate normal/fixture Compose workers and opt-in local scheduling. Quote/close publication is fenced and Decimal128; existing replay/preview/ledger remain unchanged. Owned refresh submission/status/get contracts are strict/no-store and reuse Origin/CSRF/auth/throttling. Broker admission and per-owner pending caps complement provider quotas/max25 targets. Housekeeping only touches expired auth resources/old terminal runs.

ObservedMarketGateway adds one bounded market-observation batch read to existing quote retrieval. Asset Detail's four domain reads remain fixed, with no per-lot/acquisition/row request. Missing/invalid inputs retain valid previous observations; freshness uses fixture observation age or existing calendars. Display and retention capabilities are separate default-off gates. Preview receipts/external-provider comparison are unchanged; Redis is not financial transactionality and upstreams are not locked. UI uses bounded explicit checks/retry/cancellation, not continuous polling. No Priority6, provider activation or production scheduling/deployment.

## Priority4 Asset Detail boundary — 2026-10-06

Priority1–3 CLOSED / APPROVED; only Priority4 implemented. New scoped GET `/portfolios/:portfolioId/instruments/:instrumentId/detail` joins current server FIFO lots to original owned BUY provenance and returns immutable instrument-only activity/void metadata. Four fixed domain reads from the consistent economic state plus batch canonical metadata; one replay and existing active-instrument quote/FX batches. No per-row request/query or financial-engine rewrite. Independent bounded numbered pages default20/max100. Position/holding summaries omit unbounded lot arrays; no unrelated holdings/accounts are exposed. Known canonical/no-owned-position is explicit empty; unknown/unowned404. [Exact contract](ASSET_DETAIL_API.md).

Asset UI reuses the approved shell/panels/tables/financial formatters; full-width provenance disclosure avoids narrow-column fragmentation, and only the new tables reuse stacked rows below1024px. History remains one separate permitted bounded request with60-second reuse across pages; existing detail-cache/write invalidation behavior remains. Provider observations cannot be transaction-locked; accepted provenance remains immutable. No Priority5/6, provider activation, dependency, deployment or account/financial policy change.

## Priority 2 canonical discovery boundary — 2026-10-05

Authenticated **GET /api/v1/instruments/search?q=&limit=20** uses the authoritative local registry; limits 1–30, query length <=100, strict unknown/control-character rejection, no-store and the shared instrument-route Redis bucket. Exact canonical ID > verified alias > exact symbol > exact name > symbol prefix > substring matches; NFKC/case/whitespace normalization, multi-token matching and ASCII symbol/canonical-ID tie-breaks. Empty query is bounded catalogue browsing. Responses explicitly report truncation and provider capability states. Legacy GET /instruments and global owned-ledger search remain compatible.

Registry validation rejects canonical/exchange/currency conflicts and ambiguous primary provider aliases; initialization inserts verified additions without changing existing identities. Bounded DB read <=1000 identities, fail-closed capacity guard; no arbitrary provider symbol or automatic candidate registration. The 13-record supported universe is curated, not exchange-wide coverage. Primary aliases remain providerId; only verified extra alias 532540 is added for TCS:BSE.

DiscoveryAdapter declares search/entitlement/coverage/credential verification separately. All must pass before a bounded candidate search; 3-second timeout, max30 candidates, malformed/conflicting/unknown identities rejected; fallback visits only permitted adapters, with authoritative catalogue available throughout. Runtime Yahoo/CoinGecko search adapters stay capability-unavailable, with no network transport/key auto-activation. Provider metadata verification does not confer market rights: API startup passes the original six-record market scope to LiveMarketGateway, and unsupported new quote/history requests make no network call. Demo/local fixture gateways and Decimal engine are unchanged.

The UI submits search explicitly, shows exchange/currency/name before selection, preserves a canonical selection across no-results/outage, and allows explicit retry. Typing never becomes a transaction ID. No server-authoritative transaction preview or later-priority work is introduced. [Plan](PRIORITY_2_PLAN.md).

## Implemented local writable fixture boundary — 2026-10-05

Approved L01 is implemented for **Priority 1 only**. Startup explicitly selects normal, read-only demo or local writable fixture gateway. LiveMarketGateway rejects fixture/demo mode. LocalFixtureMarketGateway supplies labelled string quotes/reference prices, current FX, one historical USD/INR date and two synthetic history points without upstream/cache/live fallback. Real authentication/ownership/CSRF/throttling and existing transactional immutable ledger/Decimal engine are reused; no writable identity/ledger is seeded.

Dedicated loopback-only Compose profile publishes **5190/3020**, Mongo **folio_local_fixture** and Redis **DB 1 / folio:local-fixture** on existing local hardware. Explicit flag, dev/test environment, local storage/origin and actual Mongo connection name are validated before model initialization. Random integration DB names are allowed only in test. Normal/demo reject reserved fixture storage; fixture mode rejects enabled live providers/demo. Host-process fixture API binds loopback; Docker-internal binding remains behind loopback-only ports. Existing production guard stays intact. Separate **folio_fixture_refresh** prevents overwriting normal/demo cookies, since ports do not isolate cookies. No normal .env/credential inheritance.

Strict no-store **GET /api/v1/auth/local-fixture** exposes only a mode boolean before signup. Verified fixture PublicUser includes optional `localFixture: true`, retaining the notice during status-request failure. Shared FX provenance adds `local-fixture`; string financial contracts remain. OpenAPI documents the separate cookie and **27 auth/demo/fixture/domain operations**. [Configuration](LOCAL_FIXTURE_MODE.md), [actual evidence](PRIORITY_1_EVIDENCE.md).

Vitest caps simultaneous test files at two to bound Argon2 memory and replica-set index initialization. Concurrent-mutation tests still issue parallel requests. No timeouts/coverage thresholds/tests relaxed. No new dependency/lockfile, engine rewrite, discovery/jobs/CRUD or deployment change. L02 is approved but awaits Priority 6. Prior audit statements below are historical; fixture UI awaits focused review.

## Current local-first audit boundary — 2026-10-05

[Remaining Product Work](REMAINING_PRODUCT_WORK.md) records actual missing product capabilities after fresh local regression checks. No architecture or application change is made by the audit. The proposed explicit local-only writable fixture profile would require isolated database/cache, visible provenance and fail-closed configuration; it is not approved or implemented and must preserve normal-account fixture prohibition and read-only public demo. Local P0 JobRunner work is separate from deferred production scheduler/backup choices. Keep Node/pnpm/strict TypeScript, Mongo replica-set transactions, Decimal128/string contracts and security guards. Public infrastructure selection and purchases are deferred until local P0 passes. The following phase/deployment statements are historical status; latest priority is local product completion.

**Phase 1/2 are CLOSED / APPROVED; Phase 3 engineering and visual review are APPROVED on codex/phase-3-domain from Phase 2 closure5ad2baa.** Binding approvals are in [DECISIONS.md](DECISIONS.md); implementation evidence is in [PHASE_3_EVIDENCE.md](PHASE_3_EVIDENCE.md). Existing monorepo/security/visual boundaries are preserved. The visual gate is closed; Phase 3 itself remains open for public deployment, O02/O04/O06 operational verification and applicable provider entitlement/keyed smoke. [Approval record](PHASE_3_VISUAL_APPROVAL.md). Main remains Phase 1; no architecture change accompanies this approval.

Phase 3 adds a separately typed MarketCache with encrypted payloads, atomic Redis leases/counters and stale-while-revalidate; auth limits remain unchanged. Account export/deletion includes portfolios/economics/voids/quantity projections transactionally and serializes against writes. Decimal strings survive lossless provider parsing and exact Decimal128 input storage; the Yahoo wrapper's parsed float result is discarded. Public startup rejects production until O02/O04/O06 are resolved and verified. Approved X03–X05/O06 demo policies are implemented.

## Implemented Phase 3 domain boundaries

Economic records and void events are immutable; privacy erasure is the explicit account-deletion exception. Transactions touch the owning user's auth/domain revision and portfolio revision so concurrent writes/deletion cannot leave oversells or orphaned data. Idempotency is per-portfolio, normalized payload hashes detect conflicting retries, sequence assignment/projection/audit commit together. Replay orders by effective UTC instant then sequence and validates every point, including backdated inserts/voids. Economic as-of is supported; knowledge-as-of snapshots and performance engines are later work. The schema supports many portfolios; P0 exposes one idempotent default only.

FinancialDecimal uses private 100-digit precision/half-even rounding. Input quantities allow18dp, prices10dp and exact34-significant-digit Decimal128 storage; overflow/precision loss rejects. Derived costs/lots/valuation are Decimal calculations serialized as strings, recomputed from the ledger rather than rounded back into stored cost projections. Quantity-only projections carry revision/dirty-from/version for later rebuilds. Replay is bounded at10,000 economics per portfolio and rejects additional records explicitly; no silent truncation. Display rounds base/average-cost money to2dp, retains18dp quantities/10dp quote precision, and computes chart display coordinates with Decimal while exposing exact history points.

Owned API routes precede strict auth-route query handling and enforce verified identity, owner scope, uniform404, no-store, Origin/custom-header CSRF, strict contracts, deterministic capped pagination and Redis limits. Search exposes canonical instruments and only the caller's ledger. No account/custody/broker model. Sector is Unknown until authorized metadata verifies it.

The read-only demo uses DEMO_MODE, folio_demo and folio:demo exclusively. A verified seeded identity receives ordinary rotating sessions; all account/financial writes and shared-identity privacy export are denied, while refresh/logout and local theme display work. Fixture quotes/FX are labelled and only available through DemoMarketGateway; constructing a live gateway in demo mode rejects. Seed is idempotent and fails on inconsistent existing data.

Dockerfile.release builds strict API/static web artifacts and installs only164 frozen production dependencies in the original workspace layout. Non-root runtime retains compiled shared exports; no source secrets, dev server or host dependency tree. Lifecycle scripts are skipped in that dependency stage and packaged Argon2 platform prebuilds are verified by runtime import. Production startup stays fail-closed. Local artifact smoke deliberately uses NODE_ENV=test; it is not HTTPS/public deployment evidence. [Operational prerequisites and candidates](DEPLOYMENT.md) remain proposals, not approved hosts.

## Repository and module boundaries

The working directory had no application files, manifests or remote and only an empty pre-initialized Git repository. Reuse of that repository is the only bootstrap deviation from “git init”; no prior implementation was assumed. First commit contains only six documentation skeletons. Phase 0 adds documentation/evidence and .gitignore. Additional FRAME_INVENTORY/PROVIDER_AUDIT/PHASE_0_EVIDENCE docs keep the required handoff readable and preserve audit provenance; no alternate application layout is proposed.

Phase 1 implements §13's layout:

```text
apps/web                     React/Vite/strict TS
apps/api/src/
  config models routes controllers services jobs middleware providers ai utils
apps/api/tests/
packages/shared              strict Zod contracts + shared TS types/constants
packages/design-tokens       generated Figma variables/styles/geometry provenance
docs/                        architecture/ADRs/progress/demo/design handoff + audit evidence
scripts/                     seed/job runner/fixture tooling
docker-compose.yml           api + web + mongo + redis + mailhog
.github/workflows/ci.yml
.github/dependabot.yml
.env.example
README.md
```

React shared DS components live inside apps/web; no extra unrequested component package. UI uses TanStack Query for server state, Zustand for small local state, Router for release routes, RHF/Zod for forms, Recharts for server-produced numeric series. Financial strings must not be coerced to floats for calculations; plotting receives controlled display coordinates while exact values remain in tooltips/accessibility tables.

API controllers validate/authenticate/authorize then call domain services. Models never embed external provider logic. Shared schemas generate OpenAPI and response/error contracts; explicit nullable/unavailable/degraded states are part of schemas. Instrument IDs are canonical and server-verified, not user-typed provider tickers.

## System diagram

Phase 2 implemented boundary: users, refresh_families, refresh_tokens, auth_tokens and audit_logs are real Mongo collections with unique email/token hashes and TTL/indexes. Session rotation, replay revocation, password invalidation and deletion use replica-set transactions. Refresh families carry a serialization revision; users carry authVersion and actionTokenRevision. JWT checks include active family, verified user and authVersion, so revocation also invalidates previously issued access tokens. TTL cleanup never authorizes expiry.

JWTs expire in 15 minutes; families after 30 days absolute; verification after 24 hours and reset after 30 minutes. Redis atomic INCR/EXPIRE enforces 20 mutation requests/minute per IP/route and 10 auth email requests/minute per normalized account/route (120 read requests/minute); failures return 503. Five wrong credentials trigger progressive 30-second-to-15-minute lockout. MemoryCache exists only for explicit tests. The runtime always wires Redis. Deployment must use stable server keys and an explicit trusted-proxy/IP policy; current local HTTP uses an exact Origin/custom-header CSRF policy and a documented Secure-cookie exception.

Only /api/v1/me determines account ownership from verified bearer identity. Strict schemas reject injected owner/role/currency/query fields. JSON/CSV export includes owned public profile/audit data, excludes credentials and protects spreadsheet formulas. Deletion checks password plus DELETE confirmation and transactionally removes all five collections' owned data. The remaining deletion event contains no identity/IP/browser. Any future owned collection must extend both export and deletion before it ships. Audit expiry defaults to 90 days.

Frontend routes cover register, verify/resend, login, forgot/reset, expired session, privacy and account preferences/password/export/delete. TanStack Query owns in-memory account state; Zustand owns in-memory access credentials. Navigator Locks plus a single-flight promise serializes cookie rotation across tabs; no token enters browser storage. Explicit loading/error/invalid/expired/unverified/unavailable states reuse the approved DS. Portfolio defaults/onboarding, TOTP/session management and Google OAuth remain their original phases/tiers. Production EmailProvider selection O04 and HTTPS/Safari checks are deferred until authorized deployment; local MailHog is real SMTP.

```mermaid
flowchart LR
  Browser["React UI · Figma DS · both themes"] --> Host["Frontend host · same-origin /api proxy"]
  Host --> API["Express API · auth · strict Zod · ownership"]
  API --> Domain["Decimal ledger / projection / valuation services"]
  Domain --> Mongo[("MongoDB · Decimal128 · durable ledger")]
  API --> Cache["CacheStore · Redis production / memory tests"]
  Domain --> Market["MarketDataProvider · capabilities · fallback · breaker"]
  Market --> Upstream["Yahoo / CoinGecko / daily FX · approved sources"]
  API --> News["RSS metadata ingestion · tagging · permitted sources"]
  News --> Mongo
  API --> AI["LLMProvider · typed scoped tools · grounding"]
  AI --> Domain
  AI --> News
  AI --> Model["Selected production LLM"]
  Jobs["JobRunner · BullMQ local / HMAC HTTP or CLI cloud"] --> Domain
  Jobs --> News
  Jobs --> Mongo
  Scheduler["External scheduler · quota-aware cadence"] --> Jobs
  API --> Mail["Console/MailHog dev · selected production email"]
```

Trust boundaries: browser inputs and AI/tool arguments are untrusted; authenticated user identity comes only from server middleware. Provider bodies/RSS snippets are untrusted data, never executable instructions. Outbound requests use a fixed allowlist, bounded body/redirect/timeouts; link rendering sanitizes text/URLs and never fetches arbitrary model-supplied URLs. Public article links do not authorize scraping/full text.

## Data model and index plan

All §6 collections are planned, activated only by tier. Economic money/quantity fields are Decimal128; API serialization is decimal string with presentation-only rounding. users default INR/timezone preference, canonical instrument native currency/exchange/sector/provider IDs, portfolios user-owned with many-capable schema and P0 one default.

```mermaid
erDiagram
  USERS ||--o{ REFRESH_TOKENS : owns
  USERS ||--o{ PORTFOLIOS : owns
  PORTFOLIOS ||--o{ TRANSACTIONS : records
  INSTRUMENTS ||--o{ TRANSACTIONS : identifies
  PORTFOLIOS ||--o{ HOLDINGS : derives
  INSTRUMENTS ||--o{ HOLDINGS : identifies
  INSTRUMENTS ||--o{ PRICE_HISTORY : quotes
  PORTFOLIOS ||--o{ PORTFOLIO_SNAPSHOTS : values
  USERS ||--o{ GOALS : owns
  PORTFOLIOS o|--o{ GOALS : optionally_links
  USERS ||--o{ ALERTS : owns
  INSTRUMENTS ||--o{ ALERTS : targets
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ CHAT_CONVERSATIONS : owns
  CHAT_CONVERSATIONS ||--o{ CHAT_MESSAGES : contains
  USERS ||--o{ PENDING_ACTIONS : approves
  USERS ||--o{ AUDIT_LOGS : produces
```

FX_RATES, NEWS and JOB_RUNS are shared market/operational collections. Separate email verification/reset token storage (hash/TTL), ledger void events, projection version/dirty tracking and alert-kind/currency additions require documented schemas. D13 now assigns Watchlist P1, but its model/API remains unapproved; many-goal links await D11. Refresh token TTL is housekeeping, not expiry authorization.

| Collection / tier                       | Important proposed indexes and reason                                                                                                                                |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| users / P0                              | unique normalized email; ensure lowercasing before writes                                                                                                            |
| refresh_tokens / P0                     | unique tokenHash; userId+familyId+revokedAt; expiresAt TTL; atomic rotation/reuse-family revocation                                                                  |
| portfolios / P0                         | userId+createdAt+_id; partial unique userId where isDefault=true                                                                                                     |
| instruments / P0                        | unique canonicalId; assetType+exchange+symbol; aliases/search indexes based on actual lookup plan                                                                    |
| transactions / P0                       | portfolioId+instrumentId+date+createdAt+_id deterministic replay; portfolioId+date+_id list; portfolioId+idempotencyKey unique partial nonempty; importBatchId in P1 |
| holdings / P0                           | unique portfolioId+instrumentId; portfolio-scoped sort/search indexes only where explain() justifies                                                                 |
| price_history / P0 history, expanded P1 | unique instrumentId+date; provenance/currency/adjustment policy stored with values                                                                                   |
| fx_rates / P0                           | unique pair+date; daily rate date/source provenance                                                                                                                  |
| portfolio_snapshots / P1                | unique portfolioId+date, revision/recompute marker; shared job only operates explicitly owned portfolio records                                                      |
| goals / P1                              | userId+targetDate+_id; portfolioId foreign-key index when supplied                                                                                                   |
| alerts / P1                             | userId+active+_id; instrumentId+active; extended kinds/currency need migration after D12                                                                             |
| news / P0                               | unique canonicalUrl; publishedAt+_id cursor; symbols+publishedAt; contentHash; text headline/snippet candidate subject to D09                                        |
| chat_conversations/messages / P0        | userId+createdAt+_id; conversationId+createdAt+_id; ownership checked on both conversation and message                                                               |
| pending_actions / P1                    | userId+status+expiresAt; expiresAt TTL; confirm is atomic and 10-minute expiry enforced in code                                                                      |
| notifications / P1                      | userId+dedupeKey unique; userId+read+createdAt+_id                                                                                                                   |
| audit_logs / P0                         | userId+at; action+at; redacted meta, approved retention policy                                                                                                       |
| job_runs / P0 jobs                      | name+startedAt; job idempotency/checkpoint keys to prevent duplicate work                                                                                            |

Every foreign key/query path will be evaluated with explain() and realistic data; do not create every hypothetical compound combination against a 0.5GB free database. Owner checks are not replaced by indexes.

## Ledger and valuation flow

Financial arithmetic remains decimal from input → upstream parsing → storage → calculation → API. Preserve JSON numeric tokens from providers (lossless-json candidate) before converting to Decimal; JSON.parse number conversion cannot be repaired later by String(number).

Transaction creation: authenticate and verify portfolio → resolve canonical instrument → strict type-specific validation, supported native currency/FX/date precision → idempotency key → lock/version and atomic append/projection update → replay all entries including backdated transactions to ensure no negative units at any date → invalidate snapshots from effective date → return server valuation. Concurrent sells cannot independently spend the same units; local/test Mongo replica set supports transactions.

X03 proposal: immutable economic entries; append-only void events with reason/actor/time; API void metadata derived or maintained only in projection. Repeated void is idempotent; replacements are new entries. SPLIT needs explicit ratio numerator/denominator; units/cost adjust without realizing P&L. Dividend is cash income, not reinvested. FIFO lots preserve historical FX and fees. Displayed average local cost is remaining cost divided by remaining units, not total cost.

```mermaid
sequenceDiagram
  participant UI as Browser
  participant API as Authorized API
  participant DB as Mongo ledger/projections
  participant Q as Cache/MarketDataProvider
  participant FX as FX provider/cache
  UI->>API: GET portfolio valuation
  API->>DB: Verify owner, load positions/rebuild dirty projection
  API->>Q: Unique instruments, single-flight SWR quotes
  Q-->>API: price/null, previous close/24h, asOf, source, marketState, stale
  API->>FX: Resolve each non-base pair with provenance
  FX-->>API: rate/date/source or unavailable
  API->>API: Decimal value and historical cost, P&L, FX, allocation
  API-->>UI: Exact strings + oldest asOf + quality/completeness/degraded
```

valueLocal = units×price; valueBase = valueLocal×currentFx; costBase sums remaining lot purchase costs using each stored historical FX including fees. Server computes local/base returns, realized FIFO P&L, income and daily change. FX return difference is percentage points with named denominator; any absolute FX component needs approved multiple-lot convention (X04), not ad hoc currency subtraction.

Missing uncached price returns null/unavailable, never cost/zero. X04 proposes known subtotal plus coverage and unavailable derived ratios; stale usable quotes retain source/date and degraded=true. Top-level asOf is oldest used input, including disclosed FX date. Equities open/closed freshness uses versioned exchange calendars/exceptional sessions; crypto 24×7/rolling 24h. Frankfurter daily-reference FX cannot claim realtime.

P0 allocation is class/instrument/sector/currency plus configurable concentration flags (sector >40%, instrument >25%). Unknown metadata has an explicit category. P1 historical snapshots/TWR/XIRR use approved cash-flow/benchmark convention; backdates/voids recompute affected dates. CAGR needs valid span; XIRR must explain non-convergence/insufficient flows. Risk/attribution metrics remain P2 and methodology-gated.

## Auth and threat model

Access JWT stays memory-only, 15-minute expiry. httpOnly Secure refresh cookie scoped to same-origin API; hashed refresh secrets with family tracking, rotation, device metadata and reuse revocation. No localStorage token. Argon2id candidate; password reset/verify tokens hashed/expiring/single-use. Refresh, logout and state-changing cookie-backed routes enforce CSRF and origin policy.

```mermaid
sequenceDiagram
  participant UI as Browser
  participant API as API
  participant DB as Refresh-token store
  UI->>API: POST refresh + cookie + CSRF/origin proof
  API->>DB: Atomically consume valid token hash
  alt Valid current token
    DB-->>API: Rotation succeeds
    API->>DB: Store replacement hash/family
    API-->>UI: New Secure httpOnly cookie + memory access JWT
  else Revoked/reused token
    API->>DB: Revoke entire token family, audit
    API-->>UI: Authentication expired
  end
```

| Threat                                                | Planned control and meaningful verification                                                                                        |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| IDOR via nested resource IDs, AI arguments or imports | Server user injection + owner checks for every resource; two-user read/mutate tests on every endpoint                              |
| Refresh replay/race and reset token replay            | Atomic rotation/family revocation; concurrent refresh tests, replay tests, CSRF tests                                              |
| Oversell/backdated ledger divergence                  | Transaction/version concurrency + deterministic full replay; property tests compare incremental/full rebuild; concurrent sell test |
| Prompt injection/ungrounded numbers                   | Untrusted provider text framing, strict allowlisted tools, owner scope, validation/retry/fallback, adversarial eval suite          |
| SSRF/unsafe news links                                | Fixed outbound hosts, timeout/size/redirect policy, safe text/url rendering; arbitrary URL rejection tests                         |
| CSV formula injection/idempotent import               | Format-aware normalization; formula-safe export; row-level errors and duplicate/undo fixtures (P1)                                 |
| Leaked tokens/secrets/2FA                             | Ignored env + host secret manager, redacted pino, encryption key of 32 bytes, hash backup codes; gitleaks in CI                    |
| Rate-limit bypass under multiple instances            | Redis-backed deployed limiter; restart/multi-instance tests; in-memory only tests/dev                                              |
| Cross-origin cookie loss                              | Same-origin frontend proxy; Chrome + real Safari deployment persistence and SSE smoke                                              |
| Demo/production cross-contamination                   | Explicit DEMO_MODE/user isolation, deterministic domain-engine fixtures and visible banner, tests with network disabled            |

Strict CSP permits self-hosted fonts and safe script/connect targets. Account export/delete requires ownership and correct collection cascade/revocation. Audit logs must not contain passwords, tokens or raw provider credentials. No production secret value is in Phase 0 evidence.

## AI tool-call flow and streaming discrepancy

```mermaid
sequenceDiagram
  participant UI as SSE UI
  participant API as Authenticated chat API
  participant LLM as LLMProvider
  participant Tools as Strict owned tools
  UI->>API: Message + owned conversation
  API->>LLM: Input window + allowed read-only schema
  loop At most 5 iterations
    LLM-->>API: Tool request
    API->>Tools: Validate args, inject authenticated identity
    Tools-->>API: Facts + source/currency/asOf
    API-->>UI: Tool/progress event (no unchecked financial text)
    API->>LLM: Untrusted fact result
  end
  LLM-->>API: Candidate answer
  API->>API: Ground numbers/currency/units against tool facts
  alt Grounding fails
    API->>LLM: One constrained retry
    API->>API: Validate or deterministic fallback
  end
  API-->>UI: Stream validated answer and exact data cards
  API->>API: Persist grounding/tool summaries/usage
```

This diagram's safe streaming order is **confirmed by the user's X06 approval on 2026-10-04**: progress/tool activity can stream, but financial answer content is buffered until validation; only validated numbers reach the user. Numerical tolerance/percentage/date/currency rules must be explicit and fixture-tested; not every numeral in prose is a financial claim. No tool accepts model userId, changes data in P0 or bypasses ownership. P1 write behavior remains pending its phase decisions.

P1 propose tools create pending_actions (expiry 10 minutes). Confirm endpoint validates authenticated owner, status/expiry and current domain rules atomically; rejection/expiry/replay cannot execute. Write-through only via domain services/idempotency, never direct model DB mutations. Tool cards include actual arguments/result summaries with redaction, not guessed “grounding” labels.

## Jobs, providers and deployment

The user has confirmed the first deployment's budget and shape: **₹0/free-tier public demo**, free frontend and Express/API hosts on provider-generated subdomains, Atlas Free, compatible free Redis. No purchased/custom domain or paid-service fallback. Concrete hosts/accounts and proxy topology are not selected. Use the required same-origin /api proxy on the frontend-generated origin when the frontend/API origins differ; preserve HTTPS/Secure cookies, verified trusted-proxy/IP behavior, Redis-backed security, durable Mongo/Redis semantics, real production email, backups and all test gates. Verify the selected free services actually support these requirements before publication. A quota, retention, protocol, proxy, email or storage incompatibility is an explicit deployment blocker to report, not permission to replace persistence with memory, relax security or assume a paid plan.

JobRunner supports local BullMQ+Redis and stateless HMAC HTTP/CLI. Every job is bounded/idempotent with lock/checkpoint and job_runs evidence; verify shared-secret signature, replay window and fixed allowlist of job names. Free cloud API can sleep, so durable external scheduler triggers ingestion/refresh/backfill; schedules can delay and stale data remains visible.

CacheStore has Redis deployment and in-memory test/dev; SWR, single-flight, per-provider breaker/backoff and bounded retries. Cache keys include canonical instrument/provider/range/currency and policy version. Circuit breakers do not fabricate fallback prices. Global crypto batches use monthly reserve accounting; old history and fallback entitlements are unresolved O03/X05.

Deployment candidates and limits are in [PROVIDER_AUDIT.md](PROVIDER_AUDIT.md). Frontend/API/Mongo/Redis/email credentials are needed by first deployment after Phase 3. All required Dockerfiles/host configs will be produced even if deployment credentials are pending. A same-origin /api rewrite is required when hosts use separate registrable domains; never use an external redirect that reintroduces third-party cookies. Redis mandatory for deployed limits; read-only health vs ready distinguishes liveness/dependencies.

The Phase 1 CI workflow is configured to run frozen install, lint, strict typecheck, tests/coverage, builds, dependency audit, gitleaks and screenshot checks for shipped UI, with Dependabot. Manual deployment approval gate applies. The canonical remote is ambaragrawal33/folio. Phase 1 hosted CI run 37178104505 succeeded; Phase 2 hosted results are separately recorded in its evidence.

## Milestones, risks and inputs

Every phase ends with evidence, PROGRESS update and STOP. Every shipped UI needs live MCP reinspection, both-theme desktop fidelity and logged derived/responsive/state review. Finish/deploy P0 (Phases 1–5) before Phase 6 P1.

| Phase                     | Deliverables                                                                                                                                                                   | Main risks / decisions                                                                                                   | Inputs needed                                                                                         | Exit evidence                                                                                                            |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| 0 — audit                 | Toolchain/repo/Figma inventory, DS/tokens/contrast/gaps, providers/dependencies, plans                                                                                         | Toolchain and required P0 decisions resolved; later-phase risks remain deferred                                          | Required decisions supplied; Docker/Compose daemon verified 2026-10-04                                | APPROVED by user 2026-10-04; Phase 1 explicitly authorized                                                               |
| 1 — foundation            | Exact monorepo, strict shared contracts, env validation, Mongo/Redis, logs/error envelope, health/ready, Compose, CI/OpenAPI; generated tokens/fonts, shell/primitives/gallery | TS6.0.3 pinned with verified peers; native binaries/ESM checked; derived Light/responsive references await design review | Docker/Compose; approved pins/DS policy; user-supplied Git remote required for hosted CI              | Clean-clone stack up, CI when remote exists, lint/typecheck/build, both-theme gallery/shell fidelity                     |
| 2 — auth                  | Full register/verify/resend/login/rotation/reuse/logout/reset/change password, CSRF/rate limits/audit, profile/privacy and auth UI                                             | Missing Figma flows; refresh races; third-party cookies avoided                                                          | Prod email choice before live auth; development MailHog no key                                        | Auth+IDOR scaffolding, Playwright register→verify→login; expiry/replay tests; fidelity                                   |
| 3 — domain + first deploy | Instrument master/search/provider cache/fallbacks, ledger/projection/void, valuation, holdings/detail/transactions/dashboard, P0 settings/onboarding, seed/DEMO                | Free history/FX calendar gaps, oversell/concurrency/splits, price-null/FX/day semantics, corrected misleading labels     | CoinGecko Demo key; fallback key if chosen; hosts/Atlas/Redis/domain/SMTP/job secret; data rights/use | Financial fixtures/property/concurrency/IDOR; app public and smoke, demo with providers disabled; manual deploy approval |
| 4 — news                  | Permitted RSS metadata ingestion, dedupe/tagging, For You/Market/Portfolio/search, detail/outbound attribution/freshness                                                       | Reachability ≠ license; relevance false positives; no full text; source failure isolation                                | Approved source rights/use; scheduler; paid NewsAPI only if explicitly selected                       | Live headlines/source failure test, tags/search fixtures, deployed feed, fidelity                                        |
| 5 — AI P0                 | Provider/tool loop, injection defenses, numeric grounding/retry/fallback, safe SSE UI/cards/evals                                                                              | Pre-validation streaming conflict; tool ownership; model availability/limits                                             | Selected LLM/model/key/spend/privacy policy                                                           | CI evals incl cross-user injection, deterministic fallback, live model smoke/fidelity; **all P0 deployed before P1**     |
| 6 — P1 analytics          | Snapshots/backfill/TWR/XIRR/CAGR/benchmark/historical views, Dashboard history                                                                                                 | Flow/dividend/cash conventions; corporate actions/adjusted history; sparse coverage/recomputation                        | History coverage/benchmark convention; actual reference spreadsheet fixture                           | Hand fixtures including 365/366-day XIRR and multi-flow reference, backdated rebuild, deployed charts/fidelity           |
| 7 — P1 planning           | Multi-portfolio, goals/simulator, CSV preview/idempotency/import undo/export, price/approved-kind alerts/notifications/anomalies; Watchlist only if assigned here              | D11/D12/D13 models/methods; target currency; current broker CSV formats                                                  | Permitted real CSV samples, goal/alert/watchlist decisions; job plan                                  | Crossing/dedupe/import tests, owner tests, simulator fixtures, deploy/fidelity                                           |
| 8 — P1 depth              | Sentiment, propose/confirm, MF/metals/manual, TOTP/sessions, security pass                                                                                                     | Sentiment text prompt injection, quotes/NAV/units, expired confirm, 2FA recovery                                         | AMFI/schema/metal-unit decisions, confirm UX; any selected sentiment service key                      | Threat model reviewed, all P1 IDOR, confirm replay/expiry, NAV/CSV fixtures, deploy/fidelity                             |
| 9 — polish/release        | Full E2E/accessibility/fidelity, 500-transaction performance, clean-clone docs, complete demo, final approved deploy                                                           | Coverage/real Safari limitations, free quotas/cold starts, incomplete reviews                                            | Release/deploy approval, Safari access, accounts/backup procedure                                     | All §16 gates, measured performance, Chrome/Safari smoke, walkthrough; only then approved P2                             |
| P2 — future               | Selected risk/tax/digest/push/OAuth/admin/PWA/corporate-action UI polish                                                                                                       | No approved methods/tax rules/OAuth sender/service accounts yet                                                          | Explicit scope and method approvals with current docs/credentials                                     | Separate plan/phase branches and gates; **not begun**                                                                    |

## Verification plan (not execution claims)

Financial tests ≥90% lines: Decimal precision (18 quantity/10 price), fees, FIFO partial sells, splits/dividends, historic FX vs current FX; deterministic replay/property tests; missing/stale quotes. XIRR one year -1000/+1100 actual/365 =10%; leap-year 366 days ≈9.97%; multi-flow reference spreadsheet expected values; TWR external-flow logic; no duplicate CSV/import; confirmation numeric grounding.

Overall ≥70%, IDOR every resource endpoint, auth race/reuse/CSRF/rate limit, provider recorded fixtures without live network, failure/circuit/SWR/single-flight tests, Playwright real user path and own approved both-theme screen/state baselines. Core security/performance checks cannot be deferred just to ship a phase.

500-transaction performance and release-level clean-clone timing require Phase 9 measurements. Phase 1 verifies its foundation using actual local gates and an isolated clean checkout; see [Phase 1 evidence](PHASE_1_EVIDENCE.md). Phase 1 hosted CI and its user-approved visual foundation are confirmed. Phase 2 reuses those immutable screenshot baselines. No public URL or implemented financial-core coverage is asserted.

# Priority 3 transaction preview — 2026-10-06

The authenticated owned-portfolio preview endpoint reads a Mongo snapshot and reuses Decimal replay before/after an in-memory candidate. No economic/void/audit booking or domain revision/projection mutation occurs. Exact effects and dated FX provenance are returned with a stateless purpose-separated HMAC receipt valid for three minutes. HTTP confirmation requires that receipt plus the existing idempotency key. Each Mongo transaction attempt re-resolves canonical metadata/FX and verifies owner/auth version, payload, revision/sequence and effect hashes before writes. Expiry is rechecked; changed reviews require explicit revalidation and another confirmation. Already-booked idempotent retries return the original record. Receipt headers/fields are redacted in structured logging. [Contract and limits](TRANSACTION_PREVIEW_API.md).

Historical FX freshness has a separate commit-resolution boundary: stale cache observations cannot book new records, while the existing valuation-cache behavior is unchanged. The external provider is not database-lockable; immutable provenance records the observation actually accepted. No new provider, dependency, deployment topology or financial-engine change. Priority2 identity/search capability remains separate from live market entitlement.

# Phase 4 local News extension — automated verification; user review pending

## Country/topic filters and economic observations — 2026-10-12

News now materializes bounded country/topic classifications with version/basis, indexed separately (Mongo cannot compound-index two array fields). Classification never uses publisher headquarters or instrument exchange as country authority. OR within each scalar comma-separated dimension, AND across dimensions and existing search/source/owned scope; signed cursor fingerprints sort and bind both selections. Legacy metadata remains explicitly Unknown/uncategorized until a current-policy full feed check safely classifies retained original text. The current-policy version is2; first attribution/headline/publication dates are retained on duplicate checks.

The same News job reads at most six enabled fixed feeds concurrently under individual five-second/256KiB/no-redirect limits and publishes serially under existing Mongo/Redis generation fencing. Normal sources: Board, BLS CPI/employment announcements and three BLS Latest Numbers programs. Separate `economic_releases` holds at most four latest validated Decimal128 observations plus strict serializable provenance. It has no portfolio/ledger/FIFO/projection write path. Failed, malformed, ambiguous, older-period or older-update responses retain valid data and mark source unavailable. There is no historical snapshot/vintage or economic forecast model.

Authenticated no-store `GET /api/v1/news/economic-releases` shares the existing read limiter and strict country/topic filters, but has no portfolio scope: these are public national measures, never owned financial information. No arbitrary feed URL or write endpoint. The UI's optional numerical panel cancels reads on unmount, uses no continuous polling, and provides explicit retry. It distinguishes monthly periods, SA/NSA, preliminary/revision markers, source-feed update and Folio retrieval. Fixture/demo inputs remain in their already-isolated namespaces and labelled synthetic. [Plan](NEWS_FILTERS_PLAN.md); actual verification is recorded separately.

The read-only News service stores permitted attributed metadata in `news` and feed/check validators in `news_sources`. `news-ingest` extends the existing JobService with a distinct News lease, Mongo publication fences and durable operator runs; financial jobs and engine rules are preserved. Existing local workers admit bounded 15-minute News slots separately from default-OFF financial scheduling. Authenticated strict no-store list/detail APIs use server replay-derived current holdings for relevance, HMAC scope-bound cursors and Redis throttling; no financial/frontend calculation or account-model change. The original11Oct checkpoint used only the approved Board source; the12Oct extension above adds verified BLS sources; explicit fixture/demo News stays in existing isolated environments. [Exact contracts, rights, bounds and limitations](LOCAL_NEWS.md).

Current-policy conditional validators prevent304 reuse across content-policy changes and preserve prior partial status. Explicit latest/search/retry invalidates only owned News caches, restarts the first page and does not refetch old cursor scopes. One bounded list request plus selected detail avoids per-row HTTP queries. Actual strict/full regression and existing financial gates pass; [measured evidence](PHASE_4_EVIDENCE.md). Production scheduling, public-use activation and future methodology gates remain separate.
