# Dashboard value chart and detailed allocation

30 October 2026. User-requested local product changes, on `codex/portfolio-experience`. No Figma writes, provider activation, dependency changes, ledger migration, commit or deployment.

## Product behavior

- Negative Unrealized P&L, Unrealized return and Holdings movement use the existing red `status-negative` token. Positive values use `status-positive`; zero/unavailable remain neutral. The same treatment applies to Dashboard/Holdings P&L cells. Signed values remain visible, so meaning does not rely on colour alone. The previous `accessible-negative` role resolves to neutral text in both themes; the palette itself is unchanged.
- The chart selector defaults to **Total portfolio**, followed by the owned individual instruments. Individual asset charts remain available.
- Allocation offers **Asset class** and **Detailed allocation**. The latter uses the existing backend `instrument` allocation, with symbol/exchange, exact weights, values and donut segments. Currency allocation is removed from this UI. Partial valuation never receives renormalized weights.

## What portfolio history means

This is observed **total holdings value**, including the effects of purchases, sales and price/FX changes; it is not investment performance, TWR, XIRR or a return chart. Cash remains excluded. It records from first use, while the portfolio chart is open. No past curve is manufactured from today's holdings or split-adjusted asset prices. Backdated entries affect subsequent observations, without rewriting earlier observations as a restated historical series.

The existing server Decimal replay/valuation engine supplies every financial value. The browser only draws coordinates and formats exact strings. Existing live server valuations update the transient current chart endpoint between persisted readings. Saved readings are captured at most once per minute unless financial revision changes; timer requests run once per minute while visible, stop on unmount and have no automatic error retry loop. **Update chart / Retry chart** is explicit. Existing provider/cache/freshness and entitlement boundaries apply.

Stored readings include observation time, oldest market/FX input as-of, financial revision, complete value or null, known subtotal, coverage, freshness, synthetic flag and bounded source labels. Missing inputs create gaps rather than zero; downsampling preserves gap markers. Stale values remain labelled. The chart uses accounting currency (INR), including when the top-bar display currency differs; historical values are not converted using today's FX.

Storage is bounded to the newest 4,000 readings within 90 days and an 8 MiB serialized safety budget. Dormant documents expire using Mongo TTL, approximately 90 days after last capture; active captures prune expired points. Responses evenly sample at most 400 actual readings, retaining first/last and gap information. The chart offers 1D/1W/1M/All, real-time-spaced geometry and keyboard inspection of actual observations. With only one reading, it shows a point and explains that the series starts now.

## API, ownership and safety

`GET /api/v1/portfolios/:portfolioId/value-history` is read-only. Strict empty JSON `POST` captures an observation computed by the backend; clients cannot submit prices, values, revision or owner IDs. Both are authenticated, owned, no-store and use the existing safe errors/throttling. POST also requires Origin/CSRF and denies public demo writes. Fixture mode remains isolated in its existing database/cache configuration and visibly synthetic.

Provider resolution occurs before the Mongo write transaction. The transaction takes the existing user write guard, rechecks portfolio ownership/revision, deduplicates concurrent minute/revision admissions and appends only observation data. Changed financial revisions return a safe conflict. Redis is not financial transactionality. No economic record, void, position projection, financial revision, audit booking or preview receipt is written by capture. Empty-only deletion removes associated chart metadata only after existing economic checks; privacy erasure removes all owned chart observations. JSON privacy export includes the owned observations.

## Verification

Evidence is in ignored `.local/dashboard-value/`; approved historical screenshots are untouched. The real normal-mode browser journey used a temporary verified account and one reviewed/confirmed test BUY, then privacy-erased only that account. It observed actual Upstox data, verified the chart changed from the independently observed empty value `0` to `5005.2` INR, and confirmed persistence across an actual API restart. The test purchase price was a deliberately high manual test input to exercise losses, not a market-price assertion.

Seven browser states passed: portfolio Dark, detailed allocation Dark, individual asset Dark, portfolio Light, detailed allocation Light, 390×844 Light and mobile navigation open. All reported zero axe violations, horizontal overflow, independent scrolling and page exceptions. Actual red colours were asserted (`rgb(224,82,82)` Dark; `rgb(199,53,53)` Light); keyboard chart inspection/ranges and 56px mobile navigation/Escape passed. Rendered captures were inspected.

Final measured regression: 44 suites, 376 passed and 3 explicit opt-in skips, 275.85 seconds. Overall lines 90.43% (4706/5204); every financial-core file >=90%, minimum 93.81%, Decimal/ledger/valuation 100%. Focused contracts/domain/history suite passed 27/27. Strict typecheck, targeted ESLint, changed-file formatting, full build and financial coverage gate passed. Final logs: `final-full-tests.log`, `financial-coverage.log`, `final-focused.log`, `typecheck.log`, `final-lint.log`, `final-build.log`, `final-browser.log`, `browser-evidence.json` and `health.json`. Mongo rs0 primary, Redis PONG, normal API/web/worker health, MailHog HTTP200, running GET/POST OpenAPI paths and expiresAt TTL index were checked. Final build: 670.86 kB JS /198.68 kB gzip. The historical full Playwright suite, opt-in outage cases, dependency audit and Gitleaks were not rerun for this change; do not treat earlier results as new executions. Existing dependency advisories remain unresolved. The build's existing 500 kB warning remains visible; no chunk limit was changed. This local observed chart establishes neither production scheduling nor historical/provider redistribution entitlement.
