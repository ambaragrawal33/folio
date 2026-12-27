# Dashboard concept implementation

31 October 2026. The user selected the dashboard inside the generated Folio landing-page concept and explicitly requested replacing the existing dashboard design with that reference. This is a local frontend change on `codex/portfolio-experience`, not implementation of the landing page.

## What changed

The actual `/dashboard` now has the concept's compact Portfolio overview heading, four separate graphite metric cards, a dominant gold area chart next to allocation, a cleaner holdings table with neutral symbol monograms, and a compact sidebar with the concept's geometric Folio mark and distinct navigation icons. Existing palette/type tokens are reused. The new stylesheet is scoped to Dashboard; the original gallery/development shell and other routes retain their existing appearance. Normal Holdings identity markup remains unchanged.

The four cards display meaningful existing values: holdings value, remaining cost, unrealized P&L and unrealized return. The illustration's duplicate placeholder totals are not substituted for working metrics. Holdings movement remains available under Valuation details; concentration remains under Portfolio details. Asset-class and detailed individual-holding allocation remain selectable. Total portfolio and individual asset charts remain selectable. Chart refresh is a named, keyboard-accessible compact control; range selection, inspection, source details and retry behavior remain connected. Existing working top-bar portfolio/currency/account controls, navigation and live/refresh status are retained rather than replacing them with illustrated, nonfunctional controls or unimplemented Reports.

The gold area is only a presentation fill over the existing actual chart coordinates. No financial arithmetic, price history, projection, ledger, FIFO, provider adapter, ownership rule, API contract or observation policy changed. No historical curve or market prices were fabricated. Sparse/missing/stale/fixture states remain truthful. Current data determines the curve and values, so they naturally differ from the illustrative design image.

Desktop uses four cards and a chart/allocation row. Tablet uses two-column cards and stacked panels with readable two-column holding details. Mobile retains the 56px top bar, inline navigation and Escape/route-collapse behavior, two-column cards and stacked panels. A detected tablet overflow was corrected before final browser evidence.

## Verification and evidence

Ignored evidence: `.local/overview-concept/`. Full frontend unit regression: 100 passed /14 suites. Strict monorepo typecheck passed. Targeted ESLint, changed-file formatting and production build passed; exact logs live in the evidence directory. No dependencies were added or upgraded; the existing 500 kB warning remains unsuppressed.

Actual normal-mode browser checks used a temporary email-verified local account and one reviewed/confirmed BUY, actual permitted Upstox data, portfolio-value observations and a reload. The temporary account was privacy-erased; existing owner data was untouched. Nine states passed: portfolio Dark, detailed allocation Dark, individual asset Dark, portfolio Light, detailed allocation Light, 1280px Light, 768px Light, 390px Light and mobile navigation open. Every state reported zero axe violations, horizontal overflow, unintended independent scrolling and page exceptions. Red loss amounts, server transaction impact, four cards, keyboard ranges/inspection and the unchanged 56px mobile navigation/Escape behavior passed. Rendered desktop/tablet/mobile captures were inspected. This is measured local verification, not a new user visual approval.

Backend/financial-core tests and the historical full Playwright suite were not rerun for this frontend-only change. The prior dashboard/financial verification remains historical evidence, not a new execution. The existing UI-clarity E2E heading assertion was updated to Portfolio overview; historical capture files were not replaced.

## Source and boundaries

The generated image is a user-approved visual reference, not a Figma frame or a screenshot of the previous working app. The Dashboard root identifies `landing-concept-2026-10-31` as its design reference. Folio's existing design tokens and underlying components still provide the palette/type/control foundations. Light/tablet/mobile remain derived implementations. No Figma writes, approved screenshot overwrites, backend/financial changes, landing-page implementation, production deployment, purchase, Git commit, push or history rewrite occurred.
