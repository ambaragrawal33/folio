# India date entry and tax estimates

User authorization, 27 October 2026: one India-calendar Date for every asset; resident Indian individuals investing as capital assets; aggregate all owned portfolios. This explicitly authorizes the previously gated Tax feature. Business/trading income, non-residents, DTAA and filing are outside scope. No provider, deployment or Figma writes.

## Date contract

New date-only records persist `indiaDate`, with 00:00 Asia/Kolkata converted to an internal UTC ordering anchor. This is not an execution timestamp. Same-day ordering uses the existing sequence. The exchange calendar date at that anchor still controls the existing historical FX policy (foreign assets may have a previous exchange date). Existing timestamped records are not modified. Preview/receipt binds all fields and commit revalidates them.

## Tax implementation boundary

- Tax year 2026–27, rules checked against the Income-tax Act 2025 **as amended by Finance Act 2026**, not the Figma sample rates. Sources and effective dates remain visible.
- Persistent owner-scoped tax profile and explicit tax-only annotations; these never edit economic records, projections, accounting FX or FIFO. Privacy export/erasure includes them.
- Reuse the existing replay's actual FIFO consumption trace. No second FIFO selector or frontend financial calculations.
- Configurable old/new regime, age, ordinary income after user-declared eligible deductions, outside Folio gains/losses and paid-tax credits. Missing facts produce an incomplete estimate rather than zero.
- Domestic STT-qualified equity/equity-fund, other listed non-debt securities, specified debt funds, foreign securities and VDA are explicit user-confirmed classifications. Do not infer ETF taxation from ticker/name.
- Tax basis and deductible expenses can differ from accounting cost. STT is not deductible. Foreign tax INR amounts require sourced user tax conversions; ECB accounting FX is not silently treated as statutory tax FX. Pre-February-2018 equity and bonus tax bases require separate support and must remain unavailable.
- Tax on realized disposals is separate from hypothetical sell-today tax. Crypto has no short/long-term concession and losses cannot offset gains. Shared allowances are used once across portfolios. Per-row gain/rate is not an additive tax bill.
- Income above the verified estimator's surcharge boundary, unsupported corporate actions and incomplete classifications must visibly withhold final payable amounts. Display the relevant rates/rules and exact missing input, rather than inventing liability.
- Current quotes remain genuine, dated and source-labelled. Missing/stale quotes cannot be represented as fresh or zero. Refresh is bounded, using the existing feed and caches.

## Verification

Hand-computed slab, rebate, cess, capital-gain allowance, loss set-off, VDA, FIFO trace, partial sale/split/void, tax-input isolation, ownership, CSRF, persistence/privacy and India-date boundary tests. Actual browser checks for single-date review, tax setup, actual owned figures, Light/mobile, focus and axe. No existing accounts or financial records are changed by verification.

## Primary sources

- [Income-tax Act 2025 as amended by Finance Act 2026](https://www.incometaxindia.gov.in/documents/d/guest/income_tax_act_2025_as_amended_by_fa_act_2026-pdf): sections 2, 72, 76, 156, 194, 196–198, 202, 393.
- [Finance Act 2026](https://www.incometaxindia.gov.in/documents/d/guest/finance-act-2026-pdf-1): ordinary rates, surcharge and cess.
- [Department computation guide](https://www.incometaxindia.gov.in/w/tax-rates-and-computation).
- [Department income treatment guide, amended Finance Act 2026](https://www.incometaxindia.gov.in/w/treatment-of-income-from-different-sources-1).
- [Department TDS rates](https://www.incometaxindia.gov.in/w/tds-rates-1).

This is the implementation plan, not verification evidence or a claim of completion.
