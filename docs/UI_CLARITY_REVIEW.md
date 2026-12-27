# UI clarity pass — 26 October 2026

Status: implemented locally; product review pending. Scope: the user's request to remove long sentences and make the Dashboard and nearby product screens clean, minimal and easy to use. This does not reopen financial rules or authorize a new product milestone.

## Changes

- Dashboard, Holdings and Transactions headers show the portfolio name, INR and FIFO without repeating the engineering description of the ledger.
- Summary labels are shorter: Holdings value, Remaining cost, Unrealized P&L, Unrealized return and Holdings movement. An incomplete subtotal remains visibly **Known value · incomplete**. Coverage, status and the oldest-input date stay visible.
- **Valuation details** retains cash exclusion, remaining-cost return basis, movement methodology, incomplete-valuation meaning and unavailable historical analytics. No financial metric or calculation changed.
- Refresh is a compact action with visible pending/error/retry feedback. Attempt counts and prior-run diagnostics are available under **Refresh details**. Timeouts, limits, cancellation, idempotency and cache invalidation are unchanged.
- The asset chart has one short scope label. Source name, date, synthetic disclosure and stale status remain visible. **Source & price details** contains the full original source, history/adjustment label, unavailable reasons, checked time and cache/non-streaming explanation. A missing history gets a short visible unavailable message, with its complete reason still accessible.
- Search uses short labels and result messages. Canonical IDs, exchanges and currencies are preserved. Provider capability and identity provenance remain available under **Coverage & sources** and **Instrument details**.
- Fixture/demo notices remain conspicuous. Synthetic provenance is never presented as live data. Detailed fixture rules move into a disclosure. Settings gets a shorter introduction; its working controls are unchanged.
- Compact actions use existing DS controls. The holding selector and allocation controls have content-sized widths. No palette, typography token, icon, shell, breakpoint or mobile navigation redesign.

## Source and derivation

Connected read-only Figma MCP returned the actual design context and screenshot for **10:485** on this pass. Existing references remain Dashboard **10:485**, Holdings **27:390**, asset chart **34:85**, Settings **54:50** and the existing DS controls. Source assets and design-token package are reused unchanged.

The shorter copy and disclosure composition are **derived product UX**, including Dark. Light, tablet and mobile remain derived, not Figma-approved. Accessibility substitutions remain: native keyboard disclosures, readable labels, explicit unavailable/stale/synthetic status, exact-price table, native chart inspector and visible focus. No warning is hidden with CSS, truncated or available only on hover. Prior evidence files are not overwritten.

## Verification

Raw output is kept under ignored `.local/ui-clarity/` and `.local/upstox/ui-copy-*.txt`.

| Check                              | Actual result                                                                                                                                                        |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend regression                | `node node_modules/vitest/vitest.mjs run apps/web/src --reporter=dot`: **84/84 tests, 9/9 files**, final run 38.01s                                                  |
| Strict web typecheck               | `node node_modules/typescript/bin/tsc --noEmit -p apps/web/tsconfig.json`: pass                                                                                      |
| ESLint                             | Web source and affected browser tests: pass                                                                                                                          |
| Design tokens                      | `node packages/design-tokens/scripts/sync.mjs --check`: pass                                                                                                         |
| Production web build               | Vite 8.3.3: pass; the existing >500kB chunk warning remains unsuppressed                                                                                             |
| Real-service visual browser checks | Two focused journeys: read-only demo; isolated writable fixture account through MailHog verification, reviewed BUY, chart inspection, theme save and privacy erasure |

Focused browser command: `FOLIO_E2E_STACK=1 node node_modules/@playwright/test/cli.js test apps/web/e2e/ui-clarity.spec.ts`. The new capture directory is `.local/ui-clarity/visual/`; the gallery includes full-page continuations. Browser assertions exercise collapsed/open details with Enter, chart arrow keys/ranges, canonical search/collisions/no results, stale/missing data, theme changes and mobile Escape/route-collapse behavior. No user account is populated or reset. Only the test's own temporary fixture account is erased through the existing privacy API.

Final focused browser result: **2/2 passed in 1.0 minute**. The **23 states / 46 PNGs** report **0 axe violations, 0 horizontal overflow and 0 independent scroll containers**. Representative Dark/Light desktop, mobile, search/selection, Holdings and chart captures were visually inspected. Gallery: `http://127.0.0.1:5412/review.html` (local only). Final build: **612.83kB JS / 182.13kB gzip**, 2.62s; the chunk warning remains visible. All configured Docker health checks pass; app, API readiness, MailHog and the new gallery return HTTP200. Services are left running.

Branch `codex/portfolio-experience`; HEAD remains `1cf90831e0694387b54d8acc5320f22b6be55273`. Changes are local/uncommitted, including pre-existing Upstox work. No commit or push was made.

### Bounded failures and limitations

- Docker was initially stopped. The existing local services were started without deleting/resetting volumes. Demo-web originally served an older image, so an ignored local review override mounts the current frontend read-only, matching normal/fixture development mounts. No tracked Compose architecture was changed.
- Initial Windows and old-image frontend runs failed before final verification. Final host frontend regression passes on the current files. Test selectors were updated for intentional copy changes; assertions for financial behavior were retained.
- A fresh normal-account live Upstox journey returned a null quote on this pass and stopped before any transaction. The correct unavailable state was shown. Its temporary account was erased through the normal privacy API; no other users were touched. **This pass does not re-certify live-provider availability.** No quote was fabricated and no adapter, token, entitlement or financial rule was changed to make the test pass.
- Read-only demo data and writable local fixtures are explicitly synthetic. The demo has no historical backfill; chart screenshots use the existing isolated writable fixture mode, not invented demo history or substituted live observations.
- This is a targeted frontend verification. The entire API/financial coverage suite, complete historical E2E suite, provider licensing and production/performance acceptance were not rerun or claimed. Existing financial and provider restrictions remain binding.
- No new dependency, commit, push, main merge, Figma write, hosting, purchase or deployment.
