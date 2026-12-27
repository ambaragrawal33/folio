# India Date and Tax workspace

## Post-shutdown recovery and final checks — 27 October 2026

Docker Desktop and the existing normal-mode stack were restored with preserved Mongo/Redis volumes and unchanged configuration. Mongo `rs0` primary, Redis PONG, API ready, web/MailHog HTTP200 and healthy API/web/worker verified. No fixture/demo environment was activated. Existing provider settings were retained; no secret value was displayed.

Final source: **42 suites /369 passed /3 explicit opt-in skips**,324.62 seconds; `.local/india-tax/post-reboot-tests.log`. **90.38% lines (4604/5094)**, minimum financial-core93.81%; tax arithmetic/Decimal/FIFO/valuation100%, tax workspace94.73%. Lint, repository formatting, strict typecheck and build passed. Corrected one unsupported Testing Library option in a test; exact matching and all gate thresholds remain intact. Current build **664.17kB JS /197.09kB gzip**, with the unchanged500kB warning visible.435-file source Gitleaks scan passed; existing12 dependency advisories remain unresolved.

The unchanged real browser workflow passed again after recovery: nine states,0 axe/overflow/independent scroll/page exceptions, one India-date reviewed BUY, saved/reloaded tax profile, actual permitted quote, exact Decimal reconciliation and mobile navigation/Escape. The temporary account was erased; owner accounts/data were untouched. Latest observation: tax cost₹65,570, Coinbase-based proceeds₹66,092.4186, incremental hypothetical VDA tax including cess₹162.9946032; these are dated test observations using an explicitly manual test tax-FX assumption, not guaranteed current prices.

An initial post-reboot market response had fresh BTC price but unavailable history; the strict browser precondition stopped before booking. That failed observation is retained in `post-reboot-history-unavailable.json`. Public candles probes from host and API container returned HTTP200/300 rows. A subsequent bounded retry of the **unchanged** browser script passed, including its history requirement. No fabricated history, cache bypass or provider-code patch was introduced.

Final evidence: `final-lint.log`, `final-format.log`, `final-typecheck.log`, `post-reboot-tests.log`, `post-reboot-financial.log`, `final-build.log`, `final-gitleaks.log`, `post-reboot-health.json`, `post-reboot-browser-retry.log` and `browser-evidence.json` in the ignored task directory. Services are left running. No commit, push, main merge, Figma change or deployment.

Local implementation, 27 October 2026. [Approved scope and primary sources](INDIA_DATE_TAX_PLAN.md). No deployment, spending, Figma writes, account seeding or existing-data migration.

## Transaction date

Entry has one **Date** input: the India calendar for every asset. No visible time, UTC or second trading-date input. Review displays Date · India. New immutable records persist `indiaDate`; old records retain original exact timestamps.

India midnight is an internal ordering anchor, not a claimed execution time. Date-only entries sharing an anchor use the existing ledger sequence. Legacy timed entries retain their order, so new midnight-anchored entries precede legacy timed entries on that day. A same-day sale must still pass the existing chronological quantity validation; no historical ordering is silently rewritten. The exchange date at the anchor remains the historical FX cutoff, which can be the previous calendar date for foreign/crypto assets. The review retains the actual resolved FX date/source. Receipt, commit revalidation and idempotency remain mandatory.

## Using Tax

Open **Tax → Tax profile**. Enter regime, age, other annual ordinary income, eligible deductions and verified paid-tax credits. Declare outside Folio gains/losses and eligible brought-forward capital losses. The confirmation means zero is explicitly none, not an assumed missing amount. Other ordinary income excludes Folio dividends/capital gains, which are included by the server.

Classify owned assets using contract notes/fund documents. Generic ETF metadata is not a tax classification. Supply allowable INR acquisition costs where fees mix STT/withholding, deductible disposal expenses, and sourced tax INR conversions for foreign transactions. Confirm actual stock splits; bonus tax lots are unsupported. Tax annotations never edit economic records, accounting FX or FIFO.

All owned portfolios share one annual calculation, always INR. Active-portfolio/display-currency selection does not divide allowances. Overview shows estimated annual income tax, credits and balance; a negative balance is a potential refund. **If sold today** shows incremental hypothetical income tax alongside original acquisition dates, remaining quantities, tax costs, gains, holding terms and provenance. No sale is booked. Indicative row rates are not individually additive tax bills. JSON estimate export is available.

## Rules and limits

Rule pack `IN-2026-27.FA2026.2026-10-27` covers 1 April 2026–31 March 2027. It was checked against the [Income-tax Act 2025 as amended by Finance Act 2026](https://www.incometaxindia.gov.in/documents/d/guest/income_tax_act_2025_as_amended_by_fa_act_2026-pdf), [Finance Act 2026](https://www.incometaxindia.gov.in/documents/d/guest/finance-act-2026-pdf-1), [Department computation guidance](https://www.incometaxindia.gov.in/w/tax-rates-and-computation), [TDS guidance](https://www.incometaxindia.gov.in/w/tds-rates-1) and [NSE levies](https://www.nseindia.com/static/invest/first-time-investor-sebi-turnover-fees-stt-other-levies). Sources are visible in Rules & charges. Legal updates are not automatic; sell-today estimates fail closed outside the verified year.

Implemented calculations include progressive new/old age-dependent slabs, resident rebate/marginal rebate, eligible domestic equity STCG/LTCG, other listed non-debt ETF and specified debt-fund treatment, foreign-security holding periods, VDA, capital-loss set-off, unused basic exemption, one shared eligible LTCG threshold and separate 4% cess. TDS is a credit, not extra tax. VDA does not receive holding-period concessions or loss set-off; profits are combined per disposal before positive-profit flooring. Calendar anniversaries, not 365-day approximations, determine holding terms.

The disclosed loss-allocation order is LT losses against other LT then eligible LT; ST losses against slab ST, 20% ST, other LT then eligible LT. This is not represented as optimal tax planning. VDA cannot use capital losses or unused basic exemption. Missing/stale quotes withhold hypothetical combined tax, while independently complete recorded realized results remain available. Hypothetical sales assume zero deductible disposal expenses. Foreign sale scenarios require an explicit sourced tax FX assumption; ECB accounting FX is not silently substituted.

**Not a complete tax-return calculator:** final tax is withheld above ₹50 lakh total income because surcharge/marginal-relief computation is not implemented. Pre-2018 equity grandfathering, bonus tax lots, agricultural integration, reinvestment exemptions, foreign-tax-credit claims, business income, NRI/DTAA and return filing are unsupported. No broker-specific charges, actual TDS deductions, statutory bank FX feed or live legal-update service is invented. Estimates precede filing rounding, interest and penalties. These limitations remain material; do not describe the entire Tax scope as finished or tax-certified.

## Contracts, authority and security

- `GET /api/v1/tax?year=2026`: strict, authenticated, no-store, owner-derived scope. Snapshot of owned portfolios/ledger/voids/tax settings; combined canonical instrument query and bounded quote access. Maximum 5,000 economic records and 100 distinct owned assets; oversized datasets are explicitly rejected.
- `PUT /api/v1/tax/profile`: strict profile/expectedVersion, Origin/CSRF/JSON rules and existing Redis throttling. Public-demo writes denied. Owned annotation IDs/canonical classification checks, user write guard and Mongo transaction; stale versions return409. No ledger, void, position or financial-revision mutation.
- `tax_profiles`: unique owner/year and version. Included in account JSON export and transactional privacy erasure. No tax profile in provider job payloads or URLs.
- Existing FIFO replay remains the sole selector. Its new read-only consumption observer exposes original acquisition ID, consumed units, quantity-before and released costs. Tax basis follows those exact consumed units; no frontend or second FIFO implementation. Full-consumption residual allocation preserves exact consideration across repeating ratios.
- Current prices retain existing gated/cached provider boundaries. Existing active stream frames invalidate an active Tax query at most once per five seconds; there is no separate market polling loop. Explicit refresh, query cancellation and safe failure UI remain.

## Saved verification before interruption

Ignored evidence directory: `.local/india-tax/`. Earlier failed concurrent-build run is retained at `.local/tax-full-tests.log`; failures were timing contention plus the deliberately changed Tax capability expectation. No test timeout or coverage gate was relaxed.

- Full sequential regression: **41 suites /366 passed /3 existing opt-in skips**, 309.46 seconds; `full-tests.log`.
- Coverage: **90.25% lines (4596/5092)**, all financial-core files>=90%, minimum93.81%; tax arithmetic, Decimal, ledger and valuation100%; tax workspace94.64%.
- Subsequent final focused tests including new year-boundary/schema cases: **23/23 across6 suites**; `focused-final.log`. These are not falsely counted as a later full-suite run.
- Real browser: nine new 1440×1024 and390×844 captures, **0 axe /0 horizontal overflow /0 unintended independent scrolling /0 page exceptions**; `browser-evidence.json`. Registration/MailHog, one reviewed BUY, India-date preview/confirmation, tax setup/persistence, actual quote, independent Decimal reconciliation, Light/mobile and56px mobile navigation/Escape passed. Temporary accounts were erased via privacy deletion; owner data was untouched.
- One captured observation: tax cost₹65,570, actual Coinbase-based hypothetical proceeds₹66,116.9617, gain₹546.9617, incremental VDA tax with cess₹170.6520504. Declared ordinary income₹14,00,000 produced annual tax₹93,600. Tax FX/cost were explicit test assumptions; the quote was real. These values are a dated observation, not a promised current price or live-provider entitlement.
- Strict typecheck/build passed before final CSS adjustments; later source checks are recorded separately. Recorded JS664.18kB /197.09kB gzip; warning/limit unsuppressed.
- Dependency graph503 packages /80 peer edges /0 failures, no dependencies added. Audit remains **12 existing advisories:3 high,7 moderate,2 low**, not clean. Source snapshot434 files: Gitleaks no leaks.
- Last running-state verification before shutdown: Mongo/Redis ready, web/MailHog HTTP200,51 OpenAPI operations. Recovery checks after reboot are recorded separately, not assumed from this historical result.

Tax compositions derive from read-only Figma50:2/50:37 and the existing Folio DS. Source sample dates/crypto classifications are not legal rules. Light/mobile are derived implementations, not Figma-approved. Existing accessible accent role, controls, typography, shell and navigation are reused. Previously approved screenshots remain untouched. Branch `codex/portfolio-experience`, HEAD `1cf90831e0694387b54d8acc5320f22b6be55273`; no commit/push.
