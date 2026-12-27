# Local Upstox and portfolio experience evidence — 23 October 2026

## Scope and status

Working branch `codex/portfolio-experience`, baseline HEAD `1cf90831e0694387b54d8acc5320f22b6be55273`. Implementation is local and uncommitted; no push, main merge, Figma write, public deployment, purchase or trading operation. [Implementation and operation](LOCAL_UPSTOX.md). Product/visual review is **pending**, not automatically approved by these checks. The full Folio master plan remains incomplete.

The user's locally saved credential was checked without displaying or committing it. The normal API now supports read-only quotes/daily prices for exactly TCS:NSE, INFY:NSE, TCS:BSE, INFY:BSE and RELIANCE:BSE. Other canonical assets do not silently gain live coverage. Fixture/demo financial data and normal accounts remain separate.

## Actual provider checks

- Official NSE and BSE BOD files: exact ISIN/segment/symbol matches for all five canonical IDs. No raw arbitrary symbol entry or identity guessing.
- Actual V3 five-instrument quote request: HTTP200, success, five records.
- Actual TCS V3 daily history access check: HTTP200,30 records for the initial45-day probe.
- Actual adapter checks inside the normal API container: all five nonfixture quotes accepted; all five daily histories available,247 points each,2025-10-23 through2026-10-22.
- NSE freshness accepted under existing calendar rules. BSE remains conservatively stale because its calendar is unverified. Provider last-trade timestamps are preserved, not replaced by check time.
- Token access is not evidence of public redistribution/commercial licensing. No Mongo Upstox observations/close capture or fabricated historical portfolio value.

Sanitized raw access/count/identity evidence is under ignored `.local/upstox/access-check.json` and `five-instrument-smoke.json`. Raw market screenshots stay in local review storage, not Git. No credential or upstream Authorization header is included in the evidence.

## Verification commands and measured results

Host Node24.19.0, exact pnpm11.19.0 and TypeScript6.0.3. The host's fallback pnpm11.25 was detected and rejected by the existing strict engine gate. A session-local ignored Corepack wrapper selected the pinned pnpm without changing global tooling or relaxing checks.

```powershell
# Pinned pnpm selected in the verification session; tests use isolated random DB names.
$env:FOLIO_TEST_MONGODB_URI='mongodb://127.0.0.1:27017/?replicaSet=rs0&directConnection=true'
pnpm check

$env:FOLIO_JOB_FAULTS='1'
pnpm exec vitest run apps/api/tests/jobs.test.ts --maxWorkers=1

$env:FOLIO_E2E_STACK='1'
$env:FOLIO_E2E_UPSTOX='1'
pnpm exec playwright test apps/web/e2e/market-experience.spec.ts
pnpm deps:verify
pnpm audit --json
```

| Gate                             | Actual result                                                                                               |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Full `pnpm check`                | PASS: ESLint/token check, source formatting, strict shared/API/web typecheck, coverage and production build |
| Unit/integration                 | 303 passed,28 suites;3 explicitly opt-in cases skipped in standard run                                      |
| Overall line coverage            | 92.84% (3424/3688), above70% gate                                                                           |
| Financial-core minimum           | 95.65%, every measured file above90%; Decimal/ledger/valuation100%                                          |
| New Upstox file                  | 98.55% lines (68/69), included in the financial-core gate                                                   |
| Dedicated jobs/outage regression | 28/28 PASS including the two opt-in Docker faults,76.56seconds                                              |
| Actual live-provider browser     | 1/1 PASS on patched stack; final repeat1.6minutes                                                           |
| Dependency graph                 | 503 packages,80 peer edges, no failures                                                                     |
| Patched advisory audit           | 0 known vulnerabilities,554 dependency records                                                              |
| Gitleaks source/history          | No leaks:27.59MB reviewable working snapshot;30 commits/37.70MB history                                     |
| Docker                           | All ten configured healthchecks healthy; MailHog running and HTTP200                                        |
| HTTP readiness                   | Web5173/API3000 readiness/MailHog8025/review5411 each HTTP200                                               |
| Runtime security patch           | Container Vite8.3.3 and ip-address10.7.4 verified                                                           |
| Protected source/evidence        | No diff in financial-engine files, design-token package or previous `docs/evidence`                         |

The opt-in encrypted Redis/cache test also passed against actual local Redis DB15:1/1 selected test, with13 unrelated tests filtered out (already exercised in the standard suite). The two Docker faults and this test account for the three standard opt-in skips; those skips are not silently counted as standard-run passes. The complete older multi-feature browser suite and500-record benchmark were not re-certified in this pass. The new actual browser journey verifies the changed integration and screens; existing accepted historical evidence remains historical.

Raw command output: ignored `.local/upstox/final-check-patched.txt`, `job-faults.txt`, `browser-complete.txt`, `dependencies-final.txt`, `audit-final.json`, `gitleaks.txt`, `patched-docker-health.txt`. No gate was relaxed, no chunk warning suppressed. Generated presentation/PDF output directories were excluded from application source formatting instead of modifying their pre-existing generated files; application formatting remains enforced.

## Browser and visual evidence

Fresh normal account → actual MailHog verification → login → asset discovery **before portfolio creation** → exact canonical TCS selection → actual quote/history → keyboard price inspection/ranges → explicit default portfolio creation → BUY using the observed native price → server-authoritative preview → explicit confirmation → owned immutable ledger/quantity/valuation → Dashboard/holdings/Asset Detail → immediate Light preview and saved preferences → desktop/tablet/mobile → navigation/Escape/route-collapse → unsupported market → conservative BSE stale state → network interruption and explicit recovery → privacy erasure.

Only newly created test accounts were touched. The first failed smoke's leftover verification account was erased using the existing privacy API; later successful runs erase their own accounts. Normal user's accounts/portfolios and fixture/demo databases were never reset or copied. No broker order was placed.

**19 states /38 PNGs**,1440×1024 Dark/derived Light,768×1024 tablet and390×844 mobile. All19 have **zero axe violations, zero horizontal overflow, zero unintended independent scroll containers**. The mobile top bar remains56px, menu inline without backdrop, Escape updates aria-expanded, and route selection collapses. Native slider Home/arrow-key inspection and exact-price disclosure are available. Runtime page errors:0 in the successful journey; the network failure is deliberately induced in that isolated browser test.

Review: **http://127.0.0.1:5411/review.html**. Offline files: `.local/upstox/visual/review.html`, `checks.json`, viewport PNGs and full-page continuations. Representative rendered Dark/Light Dashboard, Holdings, Asset Detail, Settings, tablet/mobile, stale and failure states were visually inspected. Figma34:85 context and screenshot were read through the connected MCP; no Figma write. New composition and all Light/mobile/tablet states remain **DERIVED**, awaiting user review.

## Failures found and handled transparently

1. Initial normal containers still contained an older shared-contract build after new imports. Rebuilt/recreated the local images without resetting volumes; final health passes.
2. An initial overlapping Docker rebuild/regression run exhausted local process/I/O headroom: memory-replica startup, test/fork timeouts and a worker recovery assertion failed. No auth/job/financial semantics or timing thresholds were weakened. Quiet full runs against the actual Docker replica set passed, followed by the complete `pnpm check` and the dedicated faults run.
3. The first opt-in browser quote request returned unavailable; the bounded memory/Redis adapter diagnostics and later repeated actual-source browser runs passed. The unavailable state was preserved rather than converted into a fixture/zero/fake success. Live access remains dependent on upstream availability.
4. Source formatting initially included pre-existing generated presentation/PDF build artifacts. Only those output directories were excluded; the user's files were preserved.
5. Fresh advisories invalidated older clean-audit claims: Vite8.3.2 and transitive ip-address had seven advisories including one high. Actual registry Node/peer metadata was verified; narrowly pinned Vite8.3.3/ip-address10.7.4, re-resolved the full graph, frozen-installed, rebuilt local images and verified0 advisories. Node/TS/pnpm pins and all quality thresholds remain.

## Remaining limits

- On-demand cached current quotes and daily charts, **not continuous tick streaming**.
- Exactly five existing Indian equities; crypto/US/global/fundamental expansion remains unverified/unimplemented here. No CoinGecko activation.
- Daily adjustment basis unverified and visibly labelled; no historical portfolio line, snapshots, TWR/XIRR, benchmark or tax features invented.
- Upstox durable background retention/close capture remains unavailable. Existing background-refresh UI can truthfully report that limitation; use the on-demand market check for display. No fake job success.
- BSE freshness/calendar verification remains open; a recent response alone does not establish fresh status.
- Bundle warning613.35kB JavaScript/182.47kB gzip remains visible, unsuppressed; no new production/performance acceptance claim.
- Public provider rights, production email/HTTPS/backups/scheduling/deployment remain separate gates. No public release or final product-completion claim.
