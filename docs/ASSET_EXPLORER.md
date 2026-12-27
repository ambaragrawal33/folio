# Local asset explorer — 26 October 2026

The user's requested autocomplete, minimal Dashboard and real market statistics are implemented in the normal writable app: `http://localhost:5173/markets`. No demo or review gallery is required to use it.

## Product changes

- Explore assets is an existing DS Secondary button beside Record transaction. The redundant Dashboard portfolio/INR/FIFO subtitle is removed; context remains in the top bar/settings. Empty Dashboard shows search and a no-investments state rather than zero metrics and unavailable allocation/concentration cards.
- Explore has350ms debounced/abortable suggestions while typing, no initial catalogue dump, no visible result-count instructions and no Choose instrument select. Pointer selection or arrows/Enter opens a canonical asset below. Search opens a unique exact match; exchange collisions remain explicit. Escape closes the list.
- Canonical lookup lets a newly discovered instrument flow into the existing transaction preview/confirmation without relying on the first catalogue page. Form values remain mounted during metadata lookup; unresolved selected identity cannot be reviewed. No broker trade is executed.
- Available statistics: open/high/low, previous close, volume, average price, trailing-year high/low, bid/ask, buy/sell quantities, circuits and P/E/P/B. Unsupported fields are omitted, not invented. Crypto labels use rolling24h. Dashboard statistics remain disclosed on demand; Explore shows them below the chart.
- Source/date/stale and price-history basis remain accessible. Charts are observed daily asset prices, not portfolio history or streaming ticks. Light/mobile are derived UI; no engine, token, shell or Figma redesign.

## Identity and provider boundaries

**India:** Actual Upstox authenticated search expands beyond the old13-record catalogue. Supported NSE/BSE equity-segment rows require exact ISIN/key/venue/symbol relationships and supported share-series metadata. Bonds, derivatives, invalid and conflicting identities are excluded. INF fund instruments also require matching symbol/ISIN in the official NSE ETF list; a fund prefix alone never proves ETF classification. Sector remains Unknown.

**Crypto:** Coinbase public products/currencies verify eligible online USD crypto spot products. Quotes,24h statistics and daily UTC candles require no private key. The user's Coinbase key/secret was neither requested, read nor stored. Existing BTC/ETH/SOL CoinGecko identities remain unchanged; separately verified Coinbase mappings provide prices. Newly admitted providers are `upstox` and `coinbase`.

Search inserts verified instrument metadata only and checks persisted identity after concurrent imports. Existing canonical records/aliases are never silently rewritten. Escaped bounded database queries replace dependence on loading an entire universe. Market GET remains authenticated/canonical/read-only and adds optional strict Decimal-string metrics. Search/market reads never create portfolios, ledger events, voids or projections. Ownership, CSRF, throttling, preview and ledger rules remain intact.

`COINBASE_LOCAL_MARKET_DATA=true` is explicitly set in ignored server-local configuration. Startup rejects it in demo/fixture/production or remote origin/storage. Its current terms permit personal/research use and restrict other end users/redistribution; this does not authorize the future public Folio platform. Encrypted bounded caches, budgets/timeouts and stale/missing semantics remain. No durable quote/close retention or worker entitlement is enabled. No private account/order endpoints, credentials in frontend/job data, paid access or public deployment.

**US remains blocked:** No permitted US live-data source/key is connected. Existing verified US identities remain searchable with unavailable prices/history. Coinbase covers its eligible USD spot products, not every cryptocurrency worldwide. No Yahoo entitlement bypass or fabricated prices.

## Actual evidence

Ignored logs: `.local/asset-search/`.

- Integrated Upstox returned non-fixture SilverBees/HDFC Bank quotes,246 daily observations each, volume, and HDFC P/E/P/B. SilverBees ETF classification matched official NSE metadata.
- Coinbase public products/currencies/ticker/stats returned HTTP200. Integrated Bitcoin returned a real quote,24h statistics and299 completed UTC daily observations. No fabricated gaps or incomplete-current-day close.
- A fresh normal-account browser journey verified MailHog registration/login, autocomplete, these three real assets, price/chart/statistics, new-canonical transaction preview, Light persistence and390px mobile. Preview booked **zero ledger records**. Only that test account was erased through privacy API; no user data was reset or seeded.
- Four actual desktop/mobile route checks:0 axe violations,0 horizontal overflow,0 independent scroll containers and0 runtime page errors. Images are actual running-app captures; no new review gallery was produced.
- Focused tests cover exact financial strings, provider gating, malformed/missing data, classification, collisions, metadata-only persistence, safe retries and keyboard search. Existing financial/security regression gates are retained. Initial failures (stale contract key assertion and metadata-loading form unmount) and corrections are retained in logs.

Branch `codex/portfolio-experience`; HEAD remains `1cf90831e0694387b54d8acc5320f22b6be55273`; implementation remains local/uncommitted. No commit, push, main merge, purchase, AI or Figma write.

### Final measured checks

- `pnpm test:coverage`: **315 passed /30 suites**,3 explicit opt-in skips;126.96s. Overall lines **92.69%**. Every financial-core file passes90%; the gate now also explicitly includes the new Coinbase and Upstox-discovery files. Coinbase90.72%, Upstox98.03%, Upstox-discovery98.68%, composed adapters97.60%; Decimal/ledger/valuation100%.
- Strict shared/API/web types, ESLint/token freshness, formatting, API/shared build and web production build pass. Dependency graph:503 packages,80 peer edges,0 compatibility failures. Final web bundle **617.93kB /183.73kB gzip**, unchanged500kB warning policy; not suppressed.
- Final real-provider normal-account browser journey passed with0 page errors,0 axe/overflow/independent-scroll issues on its four checked routes/viewports. A temporary account's preview booked no record; that account was erased. Mongo/Redis/API/worker/web are healthy; app/API/MailHog return200. Demo/fixture services remain stopped.
- Gitleaks scan of changed source:0 leaks. Actual Upstox credential absent from reviewable files and compiled frontend. No Coinbase private credential is required or stored.
- **Dependency audit remains open:** the fresh26 October audit reports12 advisories:3 high,7 moderate,2 low. High findings identify existing Zod<4.6.6, body-parser<2.4.0 and undici<8.12.2 dependencies. These were not newly introduced by this feature; the previous23 October clean-audit result is historical. No audit suppression or unrelated dependency upgrade was made. This is not a clean security/production-release gate; dependency remediation is still required. The full `pnpm check` invocation initially stopped on stale test assertions/a composed-adapter coverage gap; final corrected regression/coverage and the remaining individual gates passed as recorded above, while the audit is explicitly not passed.

## Transaction entry layout — 26 October 2026

- Transaction entry now reuses `AssetSearch` instead of the native instrument selector. Typing opens canonical suggestions; exchange/currency stays visible and no arbitrary-symbol transaction bypass is added.
- Controlled selection lets Escape restore the existing asset/draft. An unfinished search disables Review. A different selected canonical asset clears units, purchase price, fees and FX override inputs to prevent accidental carry-over.
- Entry uses existing Units, purchase price, fees and dates contracts with shorter labels. Trading date is suggested from the entered UTC instant in the selected exchange timezone and remains editable. It is not a replacement for backend date/FX validation.
- `TransactionMarket` uses the existing authenticated provider market endpoint/query cache for the selected asset and up to three other verified instruments (TCS:NSE, INFY:NSE, BTC:CRYPTO; selected asset excluded). Requests are bounded and not continuously polled. Quote/chart/source/as-of/stale/unavailable semantics remain unchanged. No current quote is copied into purchase price; no financial calculation moves to the frontend.
- Form and market column use existing design tokens, stack below1100px, and introduce no new global shell behavior. The financial review/confirmation/receipt flow remains intact. No new dependency or provider activation.

Actual checks in ignored `.local/entry-layout/`: **91 frontend tests /11 suites passed**; strict web types, ESLint, formatting and build pass. Final build **617.84kB /183.75kB gzip**; warning remains unsuppressed. Unit checks cover canonical selection, changed-asset field reset, unfinished-search safety, Escape preservation, purchase/quote separation, timezone date suggestions and the existing exact preview/idempotency flow. Running app/API/MailHog return200; the served transaction module has autocomplete/new layout and no InstrumentPicker. Normal API/web/Mongo/Redis/worker are healthy.

**Browser verification after explicit user permission: PASS.** Fresh normal account registration, real MailHog verification/login, canonical autocomplete, real Upstox HDFCBANK/TCS quotes with246 completed daily observations and Coinbase Bitcoin with299 completed daily observations render in the actual frontend. Prices remain provider observations with source/as-of/freshness, not tick streaming or fixture data. Tests verify blank purchase price/units, unfinished-search review denial, Escape restoring the selected asset/draft, a different selection clearing financial inputs, editable exchange-date suggestion, non-mutating preview, exactly one confirmed BUY and the owned holding. The test account was erased through its own privacy API. No existing account was altered.

Six actual captured states: Dark desktop entry1440px, Dark mobile390px, Dark tablet768px, Dark desktop review1440px, derived Light desktop1440px and derived Light mobile390px. Each reports **0 axe violations,0 horizontal overflow,0 independent scroll containers**; runtime page errors0. Dark desktop and Light mobile full-page images were inspected. This is targeted browser evidence, not a claim that the full adapted E2E suite was rerun or that product-owner visual approval was given.

Initial failures remain recorded: automatic approval review first blocked account creation under the old hands-on-only restriction, resolved by explicit user authorization; a duplicate provider read in the initial harness returned unavailable, so final verification consumes the actual browser responses without duplicate requests; actual browser Escape handling exposed Chromium's default search-clear action, fixed with `preventDefault` and verified in browser/unit regression. All failed-attempt temporary accounts were also successfully erased. Initial build invocation used the wrong Vite path and failed before compilation; the corrected existing workspace Vite path built successfully. No clean security audit, production readiness or all-assets support is claimed. Existing12 dependency advisories remain unresolved.

## Official sources checked

- [Upstox search](https://upstox.com/developer/api-documentation/instrument-search/), [quote V3](https://upstox.com/developer/api-documentation/get-full-market-quote-v3/), [ratios](https://upstox.com/developer/api-documentation/get-key-ratios/)
- [NSE ETF identities](https://nsearchives.nseindia.com/content/equities/eq_etfseclist.csv)
- [Coinbase products](https://docs.cdp.coinbase.com/api-reference/exchange-api/rest-api/products/get-all-known-trading-pairs), [currencies](https://docs.cdp.coinbase.com/api-reference/exchange-api/rest-api/currencies/get-all-known-currencies), [daily candle bounds](https://docs.cdp.coinbase.com/api-reference/exchange-api/rest-api/products/get-product-candles)
- [Coinbase market-data terms, updated7 August2026](https://www.coinbase.com/legal/market_data)
