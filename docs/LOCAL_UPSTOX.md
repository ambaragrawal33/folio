# Upstox local read-only market access

**26 October update:** broader verified Indian stock/ETF discovery, local public Coinbase crypto, direct autocomplete and supplied statistics are in [Asset explorer](ASSET_EXPLORER.md). The five-record/13-catalogue scope below records the earlier23 October implementation, not today's discovery limit. Upstox Analytics is a read-only provider credential; the normal Folio application/account remains writable.

Implemented on `codex/portfolio-experience`, starting from `1cf90831e0694387b54d8acc5320f22b6be55273`. The user requested clearer Dashboard/Holdings and asset charts, then obtained an Upstox Analytics Token and saved it locally. This is local personal use, not approval for public redistribution, production operation, paid plans or brokerage trading.

## Run and use

Store the Analytics Token only in ignored `.local/credentials/.env.market-data` under `UPSTOX_ANALYTICS_TOKEN`. Do not paste it into chat, source files, screenshots or `VITE_*` variables. The token is not present in this document. The credential file is excluded from Git and the Docker build context.

```powershell
docker compose -f docker-compose.yml -f docker-compose.demo.yml `
  -f docker-compose.fixture.yml -f docker-compose.jobs.yml `
  -f docker-compose.market-data.yml --profile demo --profile fixture up -d --wait
```

Normal application: **http://localhost:5173**. Register/verify using **http://127.0.0.1:8025** MailHog, or sign in to an existing normal account. **Explore assets** opens `/markets`; search/select a canonical instrument. Global search also opens `/markets/:instrumentId`, rather than immediately opening transaction entry. No portfolio or transaction is needed to inspect market data. Recording a transaction is a separate explicit action through the existing preview/confirmation workflow.

The writable fixture application on5190 and read-only demo on5180 retain isolated synthetic data. Existing fixture accounts do not become normal accounts. No fixtures, ledger records or user accounts are copied between modes. The overlay loads the credential into the normal API only, never the web, fixture/demo services or worker. Ordinary Docker startup without this overlay retains the previous disabled provider behavior.

## Verified coverage and provenance — 23 October 2026

| Canonical ID | Upstox instrument key | Identity evidence                                         |
| ------------ | --------------------- | --------------------------------------------------------- |
| TCS:NSE      | NSE_EQ\|INE467B01029  | Official NSE BOD JSON: exact ISIN, symbol, equity segment |
| INFY:NSE     | NSE_EQ\|INE009A01021  | Same verification                                         |
| TCS:BSE      | BSE_EQ\|INE467B01029  | Official BSE BOD JSON: exact ISIN, symbol, equity segment |
| INFY:BSE     | BSE_EQ\|INE009A01021  | Same verification                                         |
| RELIANCE:BSE | BSE_EQ\|INE002A01018  | Same verification                                         |

All five actual quotes and all five one-year daily series passed a bounded read-only smoke (247 observations each, 2025-10-23 through2026-10-22). BSE prices remain conservatively **stale** because Folio's BSE freshness calendar is unverified; receiving a recent quote does not override that rule. The API's previous-close field supplies the movement reference; OHLC close or request time is not substituted for previous close or last trade time. Quotes use provider last-trade milliseconds as as-of, not Folio request time.

Official references checked before implementation: [Analytics Token](https://upstox.com/developer/api-documentation/analytics-token/), [instrument files](https://upstox.com/developer/api-documentation/instruments/), [quote V3](https://upstox.com/developer/api-documentation/get-full-market-quote-v3/), [historical V3](https://upstox.com/developer/api-documentation/v3/get-historical-candle-data/). The official BSE equity file uses type `A` for these records, unlike NSE `EQ`; identities were resolved by ISIN + segment + symbol instead of guessing a cross-exchange type.

Canonical IDs, stored provider aliases, currencies, existing catalogue13 and ledger semantics are unchanged. The new market adapter maps these verified aliases without rewriting historical metadata. CoinGecko was not activated; US/international pricing and unspecified assets remain gated. Token validity and successful HTTP responses do not establish commercial display, redistribution or indefinite retention rights.

## Data and security boundaries

- Authenticated, no-store `GET /api/v1/instruments/:instrumentId/market` accepts an exact stored canonical ID and no query fields. It returns `instrument`, nullable `quote`, `history`, `checkedAt`, `unavailableReason`. It returns no portfolio/account/ledger data, creates no portfolio and books nothing. Unknown/raw-symbol/control IDs fail before provider calls.
- The existing domain read limiter applies:60 GETs/minute/user+IP, Redis failure fails closed. Unknown canonical IDs use the safe404 envelope. No user-supplied provider URL, order endpoint or broker account/funds API is allowed.
- Normal local/test configuration only: token configuration rejects demo/fixture modes, remote origins/storage and production startup. Authorization is a server-side Bearer header, never a query parameter or frontend variable. Logging redacts credential field names; provider bodies/errors/credentials are not returned as errors.
- Financial tokens use lossless JSON and the existing Decimal validation, never floating-point financial arithmetic. Timestamp and pointer/index arithmetic remain nonfinancial. Quotes are schema/identity/currency checked; negative prices, future/invalid timestamps, duplicate/mismatched records and malformed responses cannot manufacture values. A reported zero stays distinct from missing/null.
- At most25 input instruments; verified requests are deduplicated and batched. A Redis budget caps Upstox calls at20/minute for this local adapter, in addition to existing transport/route limits. HTTPS host/path allowlist, no redirects, five-second timeout and2MiB cap remain enforced.
- Quote cache:30seconds fresh, at most300seconds retained as explicitly stale; daily history:300seconds cache,600seconds maximum. Encrypted Redis cache, leases, circuit breaker and bounded fallback reuse the existing implementation. Partial/missing updates preserve a valid prior quote as stale without changing its as-of. Cache/security failures never cause unlimited direct provider fallback.
- Durable Mongo quote/close capture remains disabled for this provider. Existing observations additionally respect the source's own display permission, so an Upstox token cannot unlock a previously retained Yahoo observation. Financial worker, append/preview/FIFO/void rules remain unchanged.

## UI scope and limitations

Dashboard now presents a current allocation ring from server weights, selected holding daily-price chart and fewer large unavailable analytics panels. Partial valuation has no ring/renormalization. Asset exploration works before ownership; the existing owned Asset Detail retains lots, acquisition provenance and immutable activity. The reusable chart adds bounded time ranges over available observations, a pointer/keyboard inspector and exact-price disclosure. Chart coordinates and allocation segments are presentation only, not a second accounting engine.

Daily candle adjustment basis is **unverified and labelled**. Prices are not reconstructed portfolio history, TWR/XIRR, benchmark attribution, tax data or automatic corporate actions. No fictitious intraday points or historical portfolio line is generated. Latest quote checks are on demand and cached, **not a continuously streaming live graph**. Current quote and last daily close may differ and retain separate dates.

Settings Light/Dark selection previews immediately on the device; **Save changes** persists existing account preferences. Other settings retain their existing implemented/gated scope. New market/chart/allocation composition and Light/mobile/tablet are DERIVED and require product review, not Figma-approved frames. Figma and historical captures are unchanged.
