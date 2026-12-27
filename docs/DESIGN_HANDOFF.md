# Folio design handoff

## User-selected animated landing concept - 31 October 2026

User explicitly asks to implement the generated landing image and add slow moving gold dots/stars plus scroll-responsive presentation. The local `/` now implements that reference using the existing Folio dark/gold palette/type foundations and native graphics, not a flattened screenshot. Product preview is labelled illustrative, with no invented financial values or private account data. New marketing composition/mobile layouts are derived from the selected image, not Figma-approved frames. Figma, previously approved captures and the existing working dashboard design were not modified by this task.

Twelve actual browser states inspected across desktop/tablet/mobile/reduced motion and connected auth screens report0 axe/overflow/independent scroll/page errors. Scroll effects preserve full text contrast; corrected caption stacking before final captures. Native motion/pause, normal scrolling, reduced-motion behavior, keyboard focus and real auth routing were verified. Sign-in copy removes an unimplemented AI promise, and the Folio brand gains a working home link without changing its styling. [Exact boundaries and evidence](LANDING_PAGE.md).

## Dashboard concept selected by user - 31 October 2026

The user explicitly requests replacing the dashboard with the dashboard inside the generated landing-page concept. This user-selected reference supersedes the prior Dashboard composition for this change; it is not a Figma design update. The actual Dashboard now identifies `landing-concept-2026-10-31`, with existing Folio palette/type foundations, four separate metric cards, adjacent gold area chart/allocation, holdings monograms and compact branded sidebar. Real financial values replace illustrative placeholders; sparse/missing/stale inputs are preserved. Working navigation/account/portfolio/currency/refresh controls are retained. Dashboard CSS is scoped; other pages and the gallery keep the existing foundation. No Figma or historical baseline write.

Nine real browser states inspected across Dark, derived Light,1280px,768px and390px: zero axe violations/overflow/independent scroll/page exceptions, named compact refresh action, keyboard chart controls,56px inline mobile menu/Escape verified. A tablet layout defect was corrected before final captures. [Exact implementation and test boundaries](DASHBOARD_CONCEPT_IMPLEMENTATION.md). This records implementation verification, not a new user approval of the rendered result.

## Dashboard total value and detailed allocation - 30 October 2026

User-requested targeted changes retain the existing Dashboard source mapping (10:485), summary roles (27:637), allocation (17:352) and chart vocabulary (34:85). Total portfolio is the default chart selector entry; individual asset charts remain selectable. Detailed allocation replaces Currency and reuses the same donut, list, exact weights and values for each holding. No new palette/type/spacing tokens. Financial loss text uses existing `status-negative` (the older accessible-negative role intentionally resolved to neutral); positive uses existing status-positive, zero/null stays neutral. Signed values carry meaning independently of colour. New observed-history composition and Light/mobile remain derived implementations, not Figma-approved frames. Existing approved baselines and Figma were not modified.

Seven actual browser states under ignored `.local/dashboard-value/` cover Dark/Light charts and allocation, an individual asset, 390px layout and mobile navigation. Zero axe violations, horizontal overflow, independent scrolling or page exceptions; keyboard chart inspection/ranges and 56px inline navigation/Escape passed. Actual desktop/mobile captures were inspected. This is implementation verification, not a replacement for the user's product review. See [behavior and limitations](DASHBOARD_VALUE_CHART.md).

## India Date and Tax workflow — 27 October 2026

Read-only Figma MCP inspected Tax50:2 and full main content50:37, including the actual render. Reused the established shell, controls, tabs, compact summary, bordered panels, money typography and data tables. Source sample tax classifications/rates/dates are replaced by actual server calculations and a versioned legal rule pack. The single India Date entry is explicitly requested; no new time/trading-date input is visible.

New tax profile, missing-input disclosure, realized/FIFO-lot and hypothetical-sale views are derived workflow compositions. Light/mobile remain derived, not Figma-approved. Active Tax tabs use the existing accessible-accent text role while retaining the source border/surface palette. No token or palette change. Fixed classification disclosure collapsing during editing, Light tab contrast, responsive summary alignment and mobile table captions before final captures.

Saved browser evidence:9 new states under ignored `.local/india-tax/`, each0 axe/overflow/unintended scroll/page exceptions, actual rendered screenshots inspected, unchanged56px inline mobile navigation/Escape. This is verification, not a new user visual approval. No Figma writes or previous PNG replacement. [Evidence and limitations](INDIA_TAX.md).

## Working context controls and live numbers — 27 October 2026

User-directed interaction changes reuse the existing native select/control geometry, typography, surfaces, semantic colors and focus treatment. Top controls now select an owned portfolio and a display currency; Settings provides mobile access without changing approved context hiding or56px inline navigation. Named portfolio creation and currency provenance reuse existing Settings forms/disclosures. Live/reconnecting/unavailable status is textual, with explicit retry; rolling digits animate real value changes, expose one exact accessible amount and respect reduced motion. Existing table span styles are scoped away from digit layout to retain normal horizontal money typography.

This composition, including Dark, Light/mobile and the rolling treatment, is DERIVED and user-directed; no new Figma approval or Figma write is claimed. Existing source mappings remain references, not a claim of a new pixel-fidelity audit. Four actual desktop/mobile checks report0 axe/overflow/independent scrolling; captures are new ignored evidence, inspected without overwriting prior baselines. [Implementation/evidence](LIVE_PORTFOLIO.md). No new palette/token or shell/navigation redesign.

## Transaction entry search and market reference — 2026-10-26

User-requested targeted layout: reuse Explore's existing autocomplete, show the selected canonical name/exchange/currency, shorten Units/Price per unit/date labels, and place the existing quote/chart component plus bounded other-instrument prices beside the form. The layout stacks below1100px using existing surfaces,20px spacing, typography, controls and semantic tokens. Accounting explanations remain available in a keyboard-accessible native disclosure; the unimplemented CSV action is removed from this entry form. Current quote/source/as-of/stale/unavailable labels remain; quotes do not become historical purchase inputs. Review/confirmation retains its existing single-column layout.

This composition, including Dark and all Light/mobile/tablet arrangements, is **DERIVED**, not Figma-approved. No Figma write, token/global shell/mobile-navigation change or historical capture overwrite. Canonical autocomplete supports arrow keys/Enter/Escape and exposes exchange collisions; the selected-asset summary is a labelled group and other-market links announce opening a new tab. After explicit isolated-test permission, six actual entry/review states at1440/768/390px report0 axe violations,0 horizontal overflow and0 independent scroll containers. Dark desktop and derived Light mobile full-page captures were visually inspected. Browser testing caught Chromium's native search Escape clearing text after restoration; preventing that default now preserves the selected asset/draft, verified in browser and unit regression. Evidence is ignored `.local/entry-layout/`; no new gallery or product-owner visual approval is claimed.

## Direct asset search — 2026-10-26

The user explicitly requests no Dashboard subtitle/result instructions, a DS Secondary Explore action and autocomplete replacing Explore's native select. Existing search icon,36px input, buttons, palette and financial type are reused. Suggestions expose canonical exchange/currency; input focus/arrows/Enter/Escape work. Loading/no-match/error states stay explicit; source/date/stale labels remain; absent optional statistics are omitted. Empty Dashboard removes repetitive unavailable cards. Existing source references10:485/27:390/34:85 and approved mobile56px inline navigation remain. This composition and Light/mobile are DERIVED, not Figma-approved. Four real normal-mode route checks at1440/390px report0 axe/overflow/independent scrolling. No Figma writes, new gallery or old capture overwrite. [Implementation](ASSET_EXPLORER.md).

## Minimal copy and progressive disclosure — 2026-10-26, derived review pending

The user explicitly requests shorter sentences and a clean, professional minimal UI. Connected read-only Figma design context/screenshot **10:485** was inspected. Existing font/token/icon/control/shell mappings remain intact. Targeted Dashboard/Holdings/market/search/fixture/Settings copy is shortened; valuation/source/job/identity explanations use native keyboard-accessible details. Essential stale/unavailable/incomplete/synthetic status and dates remain visible. Full original source, history-adjustment label and backend unavailable reasons remain accessible. No financial calculation, source palette, shell or mobile56px inline navigation change.

This composition and all Light/mobile/tablet states are **DERIVED**, not Figma-approved. Existing approved captures are untouched; new ignored evidence lives in `.local/ui-clarity/visual/`. [Review/evidence/limitations](UI_CLARITY_REVIEW.md). No Figma writes; user visual approval remains pending.

## Portfolio experience / Upstox market view — 2026-10-23, derived review pending

The user's new request permits targeted Dashboard/Holdings/chart usability improvements using the supplied references. Figma34:85 design context AND screenshot were re-read through the connected MCP with figma-design-to-code. Existing 10:485/27:390 shell/summary/table roles,34:85 chart/type/surface roles and54:50 Settings remain references. No Figma write, palette/token/font change or historical capture overwrite.

Daily-price chart ranges, exact-price disclosure, keyboard/pointer inspector, market exploration route, server-weight allocation ring, reduced unavailable-analytics panel density and instant local theme preview are DERIVED compositions, including Dark. Light/mobile/tablet remain DERIVED, never Figma-approved. The source's illustrative Bitcoin series remains dynamic provider data, never a static asset or prototype number. Existing static icons are reused unchanged.

Intentional accessibility: visible native slider focus/arrow-key inspection and exact table alternative; explicit source/date/stale/unavailable/synthetic labels; no color-only financial meaning; no false portfolio-history curve; no allocation ring on partial valuation. The56px inline mobile navigation, Escape/aria-expanded/route-collapse/context hiding remain unchanged. New captures use `.local/upstox/visual`, outside every approved baseline. Automated checks do not constitute user visual approval.

Measured [new review](UPSTOX_EVIDENCE.md):19 states/38 captures, zero axe/overflow/independent scroll. Deliberate content geometry changes: Dashboard/Holdings24px titles reuse the existing Asset title hierarchy;20px content spacing/panel padding uses existing space tokens, replacing the earlier12px composition where changed. Compact chart ranges reuse existing control typography rather than the default164px button width. These are user-requested derived usability changes, not a claim of pixel identity with earlier product frames. Shell, global DS values and old captures stay unchanged.

## News filters / release-data visual review APPROVED / CLOSED — 2026-10-12

The product owner accepts the submitted18-state/36-capture review at `277a4b0b04161f9ffa92e49ac51881041aaf68d1`. Country/topic controls, numerical cards/provenance, pending/retry/stale/unavailable states, keyboard/focus and responsive navigation are accepted as submitted. This supersedes the pending status below for this review. New workflow composition, including Dark, and Light/mobile/tablet remain DERIVED, not Figma-approved. Existing source relationships/accessibility substitutions remain binding. No application, palette/token, capture or Figma change accompanies closure. [Accepted review](NEWS_FILTERS_VISUAL_REVIEW.md).

## News filters / release-data derived workflow — 2026-10-12

Connected read-only Figma design context and screenshot re-inspected News57:335 before UI changes, using the design-to-code skill. Canonical title57:377, tabs/search57:381–389, rows57:390–414 and detail57:415–423 retain their existing source roles/geometry. No static source asset is omitted/replaced; this frame has no image asset requirement. No token, palette, shell, foundation, financial display or prior capture change.

Country/topic fieldsets and the optional economic-release panel have no dedicated source frame: they are **DERIVED workflow composition**, including Dark. Existing DS controls, semantic text, surfaces/borders/spacing and numerical typography are reused. Checkbox groups use the same accessible native-checkbox approach as approved transaction entry; native focus is retained. Apply/clear are explicit, pending controls disabled, no inferred full-country/news coverage. Economic values use reported percent/jobs units directly, never the portfolio ratio formatter or frontend calculations. Source/date/basis disclosure is text, not color alone.

Light/mobile/tablet are DERIVED and not Figma-approved. Fieldsets/cards stack naturally at390px; no clipped content or extra scroll container. The approved inline menu below the56px bar/context hiding/Escape/aria-expanded/route-collapse stays unchanged. New focused captures use a separate evidence directory; prior phase and base-News captures are protected. User product/visual review remains pending; automated accessibility/geometry checks do not close it.

## Final integrated review CLOSED; Phase4 inspection — 2026-10-11

Phase4 automated visual verification now covers [22 News states /44 actual captures](PHASE_4_VISUAL_REVIEW.md), including real official content, selection/search/empty/disabled-source views, controlled pending/stale/partial/unavailable/retry, Dark/derived Light/mobile/tablet, focused mobile detail and unchanged inline navigation. Every state0 axe/overflow/independent scrolling; user visual approval is pending. Source News57:335 proportions/title/row geometry are reused. Intentional accessibility differences: established36px DS controls rather than34px prototype tabs, stronger existing Light selected text instead of low-contrast gold, labelled filters/links, keyboard detail focus and explicit status text. New timestamps/rights/relevance/source gates are functional derivations; no sample publisher/relevance/open-market labels are copied as facts. All459 accepted workflow PNGs plus one prior gallery PNG remain unchanged. No Figma write, new palette/token or foundation redesign.

The user APPROVES/CLOSES final72-state/144-capture domain visual acceptance, including Dark and derived Light/mobile/tablet.315 prior PNGs remain protected; these final144 captures are now also accepted baselines. Earlier pending-final-review statements are historical. No foundation/financial visual behavior is reopened.

Connected read-only News57:335 design context AND screenshot inspected with figma-design-to-code. Content57:376; title57:377; tabs57:381–387; search57:388/389;760px feed rows57:390–414;372px detail57:415–423; demo notice57:424/425. [Per-screen plan and deliberate prototype discrepancies](PHASE_4_PLAN.md). Existing source paints/typography are mapped to canonical DS roles, no new palette. Static sample publisher names, High/BTC exposure and Open date labels do not establish runtime sources/relevance/market state. New News empty/error/unavailable/focus and Light/mobile/tablet are derived and await a separate review. No Figma write.

## Priority6 CLOSED; final integrated visual evidence — 2026-10-07

The user explicitly approves/closes Priority6 engineering and25-state/50-capture visual/product review. Final acceptance makes no UI/Figma/foundation change. Connected read-only contexts/screenshots refreshed10:485,27:390,32:143,47:2,54:50. [72-state/144-capture final pack](FINAL_LOCAL_VISUAL_ACCEPTANCE.md) covers actual fresh-user finance/recovery/privacy and both themes at five widths; all states0 axe/overflow/independent scrolling.315 previously approved PNGs and protected visual/application files remain hash-identical. New evidence is not re-baselining or automatic final user approval.

Directly reused roles/components, already-approved accessibility substitutions and intentional functional deviations stay unchanged. Light/mobile/tablet and workflow extensions remain DERIVED, never Figma-approved. Mobile56px inline navigation/Escape/aria-expanded/route collapse preserved. Final user acceptance review remains pending; no News/AI or new design exception.

## Priority 6 measured visual evidence — user review pending

[Actual review pack](PRIORITY_6_VISUAL_REVIEW.md):25 states/50 exact-viewport and full-page captures, Dark/derived Light1440×1024, mobile390×844, tablet768×1024. All states have zero axe violations, horizontal overflow and independent scrolling containers. Real owned rename, validation/retry, explicit empty-delete confirmation, committed-response loss/retry, replacement preservation, immutable-history block and stale first-flow recovery are covered. Keyboard input/heading/cancel/notice focus and existing mobile Escape/aria-expanded behavior pass. All263 approved workflow PNGs plus one previous gallery preview remain unchanged. Automated verification does not constitute user approval. New workflow composition and Light/mobile/tablet remain DERIVED, never Figma-approved. No visual foundation or Figma change.

## Priority 5 CLOSED; Priority 6 derived management — 2026-10-06

The user explicitly accepts Priority5 engineering and all22 rendered states/44 captures, mobile56px inline navigation, keyboard/focus and accessibility. Light/mobile/tablet remain approved DERIVED. Only Priority6/L02 is now implemented; its visual review awaits the user.

Connected read-only Figma context and returned screenshots were inspected for Settings54:50 (portfolio defaults54:547–558/name input54:550), DS Text Input2:4823 and Destructive2:4815. Existing inspected Primary/Tertiary roles are reused. There are no dedicated rename/delete/receipt/recovery frames. Name/edit/confirmation/error/first-portfolio continuation, Light/mobile/tablet are DERIVED, not Figma-approved. No new assets, colors, tokens, fonts, CSS geometry or shell changes.

Intentional composition: preserve the prior two-column currency/FIFO context and approved Settings form geometry; add the name/action workflow beneath it, rather than redesign approved forms into the prototype's three static illustrative inputs. New operational prose extends normal document height; no803px clip or independent scroller. Persistent readable labels, existing stronger semantic text roles, native disabled/pending controls, aria-invalid/described errors, visible focus and explicit confirmation are retained. Confirmation heading receives focus; cancel restores its trigger; deletion focuses the factual first-flow notice. Static blocked-history prose describes the disabled button instead of announcing a second live status; real success/error messages remain status/alert. Safe contract failures show product copy with explicit retry, never schema text or fake success. Source palette and approved typography remain unchanged.

## Priority5 refresh/recovery composition — 2026-10-06

Focused measured review: **22 states / 44 captures**, Dark/derived Light desktop,390×844 mobile and768×1024 tablet, zero axe violations/overflow/independent scrolling. [Actual captures and per-state derivation notes](PRIORITY_5_VISUAL_REVIEW.md). Existing219 accepted screenshots and foundation are unchanged. Refresh controls use existing DS roles; status/error/count/as-of composition has no dedicated Figma frame and remains DERIVED. User visual approval is pending; passing browser checks do not approve it. Figma was not modified.

Connected read-only Figma source: Primary2:4800, Tertiary set2:4895 (default/focus/disabled/compact), DataStatus2:4889 (current/stale/unavailable). Existing typography, roles, surfaces/borders, shell, money formatters and DS remain. New controls reuse portfolio notice/toolbar and Tertiary button; status is explicit text. Pending disables action/sets aria-busy; keyboard/focus/live status are preserved.

Progress/counts/safe retry/bounded-check notices have no dedicated product reference and are DERIVED. Light/mobile/tablet remain DERIVED, never Figma-approved. Source/date labels stay authoritative. No palette/widget redesign or Figma write. Prior phase/Priority1–4 captures remain protected; new review paths are separate. Automated checks do not constitute user visual approval; Priority5 review remains pending.

## Priority4 visual gate CLOSED / APPROVED — 2026-10-06

The user approves all22 Asset Detail states/44 captures, corrected provenance density, accessible pagination, keyboard/focus and derived responsive layouts. No visual change follows that approval. Light/mobile/tablet remain DERIVED, never Figma-approved. Only Priority5 may add focused refresh/retry/status composition from existing DS; read-only MCP refreshed Primary2:4800 (36px,6px radius, Inter13/18 medium, existing variable-bound colors/spacing). Existing Disabled/DataStatus primitives and approved source mappings remain authoritative. Priority5 new workflow states require separate product review; no Figma/foundation/baseline change.

## Priority3 CLOSED; Priority4 Asset Detail derivation — 2026-10-06

Priority3 engineering and all17 visual/product states are explicitly APPROVED / CLOSED. Only Priority4 adds workflow UI. Connected read-only Figma MCP refreshed full Asset Detail **32:143** code and screenshot; actual Recent Activity **34:165** uses15px section heading,32px header,44px sample rows,13px financial IBM Plex Mono and12px padding with existing semantic surfaces/borders. Position context **34:128**, metadata **34:196** and existing approved primitives/type/tokens/shell/chart remain references. No Figma/static asset/palette/foundation changes. Prototype numbers, trade/custody fields and unsupported analytics remain excluded under approved domain decisions.

Remaining-lot provenance, complete immutable instrument activity, void exclusion labels and coverage/empty/error states have no dedicated product frame and are DERIVED. Existing Panel/table/description-list/Button/pagination and financial display are composed. Full-width native details retain original BUY price/fees/FX/date without squeezing into a column; closed rows show current engine quantities/costs and source. New tables alone reuse the existing stacked labelled-row pattern at1024px and below, where the220px tablet sidebar leaves insufficient width for6 financial columns. Type sizes/palette/shell breakpoints remain unchanged. Rich source/void information adds natural height beyond the source44px sample rows; it is not silently omitted to match a screenshot.

Accessibility retains stronger existing semantic text roles, persistent labels/captions, native details/keyboard focus, explicit ownership/void/missing status, independently named pagination landmarks and programmatic heading focus after retrieval/page changes. No nested scrolling container. Light/mobile/tablet remain DERIVED, never Figma-approved. New capture paths preserve all175 approved PNGs. Focused Priority4 user visual review is pending; automated checks do not approve it.

[Actual Priority4 visual review](PRIORITY_4_VISUAL_REVIEW.md):22 states/44 exact-viewport and continuation PNGs, all0 axe/overflow/independent-scroll. One/multiple/consumed/split lots, dividend/mixed/void activity, foreign cost provenance, no position, unknown ID and complete/stale/missing/partial coverage;1440×1024 Dark/derived Light,390×844 mobile,768×1024 tablet. All175 prior captures hash-verified unchanged; existing foundation regression passes. Full-page views expose all disclosures/page controls in normal document flow. User product visual approval remains pending; STOP at Priority4.

## Priority 1 CLOSED; Priority 2 discovery source/derivation — 2026-10-05

The user closes Priority 1 engineering and visual review, including all 14 states and corrected FX display. All existing approvals remain binding. Light/mobile remain DERIVED, never Figma-approved.

Before building the discovery picker, read-only connected Figma MCP refreshed **Search input 7:109**, including Default **2:4830**, Hover **7:89**, Focus **7:93**, Error **7:97**, Disabled **7:101**, Readonly **7:105**, and its actual source screenshot. Direct measurements: 36px control, 6px radius, 12px horizontal padding, 8px gap, 16px existing search icon, Inter 13px/18px medium, existing variable-bound surfaces/borders and accent focus. An initial table-row inspection **2:4868** is only supplementary, not the search source. No Figma write. [Plan](PRIORITY_2_PLAN.md).

Compose existing controlled FormField, Button and native canonical select. The search icon is the existing local Figma SVG. A persistent visible field label, explicit Search catalogue action, live result count/error/retry, exchange/currency collision disambiguation, selected provenance and truthful provider gating are **derived workflow composition**, with no dedicated source frame. The existing manual-entry reference remains **57:301 / 47:2**. Existing tokens, shell, foundation primitives and approved states are preserved. New search layout uses the existing 720px responsive breakpoint and natural document flow.

Intentional accessibility substitutions: persistent labels instead of placeholder-only identity; stronger existing semantic text roles; native keyboard select with exchange/currency/name, explicit focus ring, aria-live result status; no implicit selection/booking on typing; readable provenance wrapping. Pending search uses the existing DS Disabled button variant. **14 states /28 PNGs**, all zero axe/horizontal overflow/independent scroll; actual native arrow selection, explicit retry, Dark/derived Light desktop/mobile/tablet pass. [Focused review](PRIORITY_2_VISUAL_REVIEW.md). All113 prior approved PNGs and foundation files unchanged. New picker/provenance adds natural content height; selected identity uses an existing raised surface/panel radius token, not an exact source product frame. Automated checks are not user visual approval: **Priority 2 visual gate remains pending**. Figma unchanged; STOP before Priority3.

## Priority 1 fixture-mode review — 2026-10-05

L01 adds a visible synthetic-fixture notice and honest history/FX copy using existing **demo-banner**, compact roles, semantic colors/borders and **12px space token**. Shell/top bar/navigation/primitives/palette/type hierarchy/responsive rules and prior captures are unchanged. Connected read-only Figma MCP **get_design_context** refreshed Dashboard **10:485**, returning source IDs/styles/code and a viewed source screenshot. [Actual check](evidence/priority-1/2026-10-05/figma-source-check.json). No Figma write/new assets/palette.

Notice, local mode explanation and synthetic-history wording have no dedicated product source and are **derived workflow states**. Existing mappings: Dashboard **10:485**, Holdings **27:390**, Asset **32:143**, Transactions **47:2**, Auth **57:282/57:283**, Onboarding **57:301**, inputs **2:4823**, buttons **2:4800**. These references never make new states or Light/mobile Figma-approved. Notice grows content in natural flow to keep provenance readable; no prototype sample financial values.

Accessibility retains stronger existing text roles, explicit source/date/status labels, approved focus/36px controls and chart exact-price table/ARIA. Notice is a labelled aside, with no modal/backdrop or independent scrolling. Mobile keeps **56px top bar**, inline/static menu, selected route and hidden desktop context; Escape/route selection close and update aria-expanded. **14 new states: zero axe/overflow/independent scroll**; keyboard and unchanged foundation comparisons pass. [Focused visual review](PRIORITY_1_VISUAL_REVIEW.md).

Visual inspection found an existing FX-unit error: fractional base-minus-local return must use exact percent display scaling before labelling percentage points. AAPL now shows **6.63 percentage points**, replacing erroneous **0.07**; positive/negative/zero/null verified. No engine/stored precision/layout/token change. Existing approved captures remain historical evidence, never overwritten.

**New Priority 1 visual evidence awaits user review.** Existing Phase 1/2 and original Phase 3 approvals stay closed in their accepted scope. Light/mobile here are **DERIVED**, never Figma-approved. Earlier audit entries below are historical.

## Local P0 audit — no design changes, 2026-10-05

Existing Phase 1/2/3 visual approvals remain binding. Read-only connected MCP metadata refreshed Onboarding **57:301** and Asset Detail **32:143**, confirming Asset Detail recent-activity **34:165** (heading **34:167**, table **34:170**). The current position API returns lots but the screen does not render lots/activity; [remaining-work plan](REMAINING_PRODUCT_WORK.md) records this functional gap. This structural inspection does not claim fresh style measurements or reopen the approved compact onboarding treatment. No Figma, palette, application or approved baseline changed. Future added workflow states require their own source/derivation notes and visual review; Light/mobile remain approved derived implementations.

## Phase 3 visual gate CLOSED / APPROVED — 2026-10-05

The user's **PHASE 3 FINAL VISUAL APPROVAL** accepts the original Dark desktop states, all 14 focused Light/mobile states, 390×844 navigation OPEN, source/derivation/accessibility notes and full-page continuations at implementation **9db1a60a1f4c014d8225cc44025fef7b753204de**, **codex/phase-3-domain**. All A–Q visual areas and documented intentional functional/accessibility differences are approved. [Complete approval scope/evidence](PHASE_3_VISUAL_APPROVAL.md).

Reviewed Light desktop, 390×844 mobile and open navigation are **APPROVED DERIVED IMPLEMENTATIONS**, never Figma-approved: dedicated source product frames do not exist. This is product approval against the existing Figma design system/source references. No implementation, palette, Figma file or approved Phase 1/2 foundation/baseline change follows from this documentation update. Engineering is approved; Phase 3 itself remains OPEN for O02/O04/O06 operations and applicable provider entitlement/keyed-smoke verification. No main merge or Phase 4 authorization. Earlier review-pending statements are historical and superseded within this approved scope.

## Phase 3 read-only source inspection — 2026-10-04

Phase 3 domain screens were implemented for separate visual review, now CLOSED / APPROVED as recorded above; Phase 1/2 reviews and approved foundation/captures remain CLOSED/unchanged. Connected MCP get_design_context re-read **Dashboard10:485, Holdings27:390, AssetDetail32:143, Transactions47:2, Onboarding57:301 and Settings54:50** with figma-design-to-code guidance. All six returned non-sparse code/styles/geometry/assets and screenshots; every source screenshot was viewed. [Actual context records](evidence/phase-3/figma-contexts.json). No write tool/Figma mutation. [Approved implementation review pack](PHASE_3_VISUAL_REVIEW.md).

Live sources contain prototype trade/custody/account/settlement labels, conflicting financial columns and absent manual/void/review/partial states. The user explicitly approved **X02–X05 and Phase 3 X07–X09** before implementation. UI uses Record transaction/Void/recorded ID/effective date/signed native flows and backend-derived prices/cost/weights; no unsupported account/execution model or Figma sample values. New workflows compose existing DS tokens/controls. Settings adds actual INR/FIFO/lock context only after an owned portfolio exists; earlier accepted no-portfolio account geometry stays unchanged.

### Phase 3 source fidelity and intentional differences

| Area                       | Direct source                                                                                                                          | Implementation/retained difference and exact reason                                                                                                                                                                                                                                                                                                                                                                |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Dashboard                  | 10:485; main10:481, summary17:276/283, allocation17:352/353, holdings17:375, performance17:297, attribution17:426, concentration17:459 | Existing shell,18px title/24px mono metric hierarchy,12px gaps/6px panels/1px token borders and15px panel titles. Real holdings-only/coverage panels replace fake prototype metrics. Performance/risk/attribution unavailable until engines exist; explanatory text grows panels in natural flow. Current allocation bars reuse the source accent; no fabricated historical chart.                                 |
| Holdings                   | 27:390; header27:632/634, summary27:637, toolbar27:653, table27:681/682, footer27:779                                                  | Source18/24 title,24px numeric summary, panel/table surfaces, asset selection and numeric alignment. Real asset/search/order filters replace All Accounts, because no account model is approved. Exact backend quantities; native quotes up to10dp, average-cost cells2dp money to remain readable, detail/API retain precision. Semantic header labels replace inconsistent prototype columns.                    |
| Transactions               | 47:2; title47:234, toolbar47:253, table47:271, footer47:365, detail47:372                                                              | Source22/27 title, existing surfaces/borders and list/detail hierarchy. ID/effective date/native cash/immutable void replace brokerage/execution/settled fields under X02/X03. Long IDs wrap intentionally; action width fits its cell. Intrinsic row height accommodates provenance and accessible buttons rather than clip real text into static rows.                                                           |
| Asset                      | 32:143; title34:59, quote34:62, summary34:68, chart34:85/109, stats34:116, return34:128, metadata34:196                                | Source24px bold heading and mono values. Cost-based unrealized/FX decomposition and true provider history only; source fake performance/TWR values removed. Split-adjusted chart is price-only and never paired with historical ledger quantities. Unknown sector/missing history explicitly unavailable. Accessible exact-price table accompanies valid chart; source sample sparkline is not drawn as real data. |
| Onboarding/manual workflow | 57:301/316/317; DS inputs2:4823 and buttons2:4800                                                                                      | Manual BUY/SELL/DIVIDEND/SPLIT entry/review/FX override/void/no-portfolio/loading/error/partial states have no exact product references. Derived from DS, not Figma-approved. Source CSV is gated P1; one default INR/FIFO portfolio/no arbitrary accounts. Dynamic forms use approved36px targets and readable help/error copy rather than prototype tiny text.                                                   |
| Settings defaults          | 54:50; cost-basis control54:556/557                                                                                                    | Read-only actual base currency/cost method plus lock reason appears only with a real owned portfolio. No source/proposed editing capability falsely enabled. Reuse existing approved section/form treatment; no Phase2 header/action changes. New extension is a separate Phase3 review state.                                                                                                                     |
| Demo/search/pending        | Auth57:282, DS buttons2:4800/4804, current shell search                                                                                | No dedicated demo/search-result/fixture banner reference. Visible fixture banner, scoped results, unavailable writes are derived. Pending uses existing Primary Disabled appearance, progress text/aria-busy and no invented spinner, consistent with approved V02.                                                                                                                                                |

Reviewed Light and mobile screens are **APPROVED DERIVED IMPLEMENTATIONS**, not Figma-approved. Source palette/styles/token manifests stay byte-for-byte unchanged. Mobile uses the approved720px menu breakpoint,56px inline top bar/no backdrop, Escape/aria-expanded/route collapse, normal document flow; content grids also use approved1024px tablet breakpoint. Table rows stack into labelled blocks with semantic header accessibility; no independent scroll container or horizontal scrollbar. This is a necessary responsive derivation because there are no corresponding source frames.

Accessibility retains existing approved accessible semantic text/accent/positive/negative roles, visible focus outlines, labelled inputs/errors, keyboard actions and live states. Source gold fill is preserved; Light selected/search/demo text uses the existing stronger accent role where source gold would fail contrast. Missing values use the neutral Unavailable DS status, not a misleading green Fresh dot. No palette modification or invented tokens; native control semantics and readable36px targets intentionally differ from non-interactive prototype geometry. No Phase1/2 screenshot was updated. The user approved the reviewed compositions, functional labels, degraded states, density, responsive mappings and accessibility substitutions in the final Phase 3 review.

Dark product sources above are genuine Figma references. Light/tablet/mobile compositions remain **derived implementations**, never Figma-approved. The previously approved derived foundation is binding; the separate review of the submitted Phase3 product compositions is now approved. Historical not-started/unauthorized/review-pending statements below describe earlier boundaries and are superseded only within explicit phase authorizations and the closed Phase1/2/3 visual gates. Phase 3 operational closure remains pending.

## Current approval and Phase 2 inspection — 2026-10-04

Phase 1 final design review is CLOSED / APPROVED by the user: A–I/L, derived Light/mobile, both mobile menu states and behavior. Preserve the approved foundation without reinterpretation. Historical Phase 0/1 audit and review statements below are retained as dated provenance and are superseded by this approval.

**Phase 2 engineering and corrected visual review are CLOSED / APPROVED by the user's explicit final closure on2026-10-04**, accepting implementation HEAD **32ded912df0cac3407ee11f202d163e9686afa64** on **codex/phase-2-auth**. Auth/account security and ownership, preferences/privacy, Dark Login/Settings, derived Light Login/Settings and derived Light mobile Registration/Settings, mobile navigation closed/open, accessibility, pending/loading, validation and destructive-action treatment are approved. The mobile profile-header blocker is resolved. Corrected Settings fidelity and every intentionally retained difference documented below are accepted.

**Light/mobile are APPROVED DERIVED IMPLEMENTATIONS, never Figma-approved:** dedicated Light/mobile product reference frames do not exist. Figma and Phase 1 approved foundation/regression baselines remain unchanged. This documentation-only closure adds no screenshot baseline, redesign or implementation. Earlier review-pending statements below describe historical inspection stages and are superseded by this explicit approval. Phase 3 is not started and requires separate authorization.

Before Phase 2 frontend coding, connected MCP get_design_context inspected Auth 57:282 (complete code and screenshot), Settings 54:50 (complete context/screenshot), DS input 2:4823 and button 2:4800. Source Auth is a literal Dark 1440×1024 frame, card 57:283 at 470/132, 500×700, 6px radius, inner x35; headings 20/26px; fields 57:287/290 are 428×68; submit 57:294 is 428×34. Colors map to existing semantic tokens; unmatched geometry/type is added only as source-derived roles in the token package, not screen literals. There are no Auth static image assets to recreate.

P0 data comes from real registration/verification/login/session/reset/account endpoints; no prototype identity, demo valuation or dummy credentials. Source states: sign-in, forgot link, security and no-brokerage/custody/trade copy. Missing: registration, verify/resend, forgot/reset forms, loading/error/lockout, expired-session, privacy/change-password/delete confirmation. These are documented additions derived from the same card and shared DS controls, flagged for Phase 2 design review. Google and its separator are hidden under D05; demo entry remains unavailable until Phase 3 real demo isolation/seed exists. Added registration/privacy links occupy the removed OAuth area, with deviations recorded. Source security messaging describes only implemented controls.

Settings source 54:50 / main 54:85 / navigation 54:521 / content 54:531 / profile 54:535 informs the P0 account/preferences/privacy subset. Portfolio defaults wait for Phase 3's portfolio/ledger model; Notifications and P1 session/TOTP settings remain unavailable. Actual user name/email/preferences are loaded, changes persist, export excludes credential hashes and tokens, and deletion requires explicit password confirmation. Missing form/confirmation states reuse DS controls. Light/mobile Auth and account screens are derived; no dedicated source exists. The existing shell and responsive menu geometry/behavior are preserved.

This inspection is planning/source evidence, not a completed fidelity check. Phase 2 requires new both-theme 1440×1024 captures, state/contrast/keyboard checks and meaningful screenshot regression checks; new screenshots are provisional until the user reviews them. Figma remains read-only.

### Phase 2 completed implementation checks

The final source reinspection also checked profile detail 54:535/536–546 (raised card, square 48px avatar/4px radius, name/context, Edit profile, divider, email/account columns). [Actual MCP text responses and returned content types](evidence/phase-2/figma-contexts.json) preserve provenance; screenshots from those calls were viewed. No Figma write tool was used.

Actual Chromium checks: login Dark/Light at 1440×1024 has card x470/y132/width500, 68px fields, 34px source submit and 26px heading; final card content height703 versus source700 (natural-flow footer/action extensions). Both modes have zero automated WCAG A/AA axe violations. Register and Settings at 390×844 have no horizontal overflow. [Captured measurements](evidence/phase-2/browser-design.json) and new PNGs are implementation evidence, not approval. Settings has real user identity/preferences and the inspected 205px navigation with selected semantic roles. Existing Phase 1 five approved gallery/shell/mobile captures pass immutable screenshot comparisons (0.5% platform pixel tolerance) with no baseline edits.

Known extensions/deviations: Google/separator/demo action omitted per approved release gates; registration/privacy/resend controls added from existing DS. Register/verify/resend/forgot/reset/expired/privacy/loading/error and deletion confirmation have no dedicated source state. Settings exposes real editable P0 forms and unavailable later settings, uses natural document flow to fit security/privacy controls, and normalizes source 17px section labels to approved DS18, 29px Edit profile/35px nav controls to DS36 and 3px selected indicator to approved 2px. Profile padding/gaps use existing semantic DS spacing; no source sample identity or update timestamp is shown. These differences require review of the new states, not reopening the Phase 1 foundation.

Accessibility substitutions reuse approved aliases: stronger existing text roles replace muted literal labels/placeholders and Light accent text; source palette remains intact. Native labelled inputs/selects, aria-invalid/describedby, role alert/status, explicit selected section, keyboard focus and Edit profile focus are verified. Light and mobile Auth/Settings are derived from the existing modes/breakpoints, never Figma-approved. Production layout has no separate visual system.

Audit date: **2026-10-03**; decision status updated **2026-10-04**. Actual connected Figma file key **0QNLyxaAB3EJUo4llSttjk** was read through MCP. Design is read-only; no Figma nodes/tokens were changed, no UI recreated, and no application code exists. The user's approved Phase 0 scope is recorded in DECISIONS; later-phase details remain pending.

## Authority, evidence and connectivity

The master specification is the engineering/domain/security/tier authority; [Folio — design](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=0-1) is visual/UX authority. The supplied URL label is Folio — design; Plugin API returned root name “Document”, so a filename match is not independently claimed.

MCP discovery found **42 exposed Figma tools**, preserved with descriptions in [figma-tools.json](evidence/figma-tools.json). Successful read tools used: `use_figma` (page/node traversal, instance/variant/property definitions, variables/styles, paints, text, layout/constraints and screenshots), `get_metadata` (Auth), `get_variable_defs` (Dashboard), `get_screenshot` (Dashboard). Plugin screenshots of Dashboard and Auth were viewed as secondary checks. No `get_design_context` implementation output was requested because Phase 0 forbids implementation; structured Plugin API reads supplied the audit.

All **17 pages, 20 top-level roots, 1,137 FRAME nodes** were enumerated. Product roots: 18 at 1440×1024 for 15 surfaces (News/Goals/Alerts each duplicate). Dashboard root 10:485 is a COMPONENT, not a FRAME. **Unreadable frames: none in the enumerated inventory.** Server truncation on early DS/component reads was detected and recovered using smaller structured reads; final inventory/variables/styles/component results are complete JSON. No prototype reactions were found in inspected pages; their absence does not prove all interaction behavior.

Evidence: [all frame IDs/names/dimensions/layouts](FRAME_INVENTORY.md), [page/component bindings/copy/quality](evidence/figma-pages.json), [representative layout measurements](evidence/figma-layouts.json), [variables](evidence/figma-tokens.json), [styles](evidence/figma-styles.json), [component definitions](evidence/figma-component-families.json), [all 119 component nodes](evidence/figma-component-variants.json), [contrast matrix](evidence/token-contrast.json). These are source observations, not generated application tokens or fidelity passes.

Cover [57:1334](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A1334) was read first. It calls DS and pages 02–10 DONE and 11–16 ADDED, defines the same visual-vs-engineering authority, and calls Watchlist P1 ([57:1366](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A1366)); the spec leaves Watchlist untiered. Cover's Phase 0 “reuse/refactor/rewrite” wording at 57:1392 is obsolete for this empty repository. These discrepancies are recorded, not applied as instructions overriding the user's greenfield scope.

## Screen inventory and P0/P1/P2 verification

Routes below are **suggestions**, not implemented routes. Page order matches §0A.6. P0 ships one default portfolio while schemas support many. D01/D02 now confirm unavailable release routes/panels without fake metrics; D13 assigns Watchlist P1. No routes have been implemented.

| Page / page ID                    | Actual top root(s)                                                                                                                                                                           | Suggested route                                                                                               | Tier                                         |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| 00 Cover / 0:1                    | [57:1334](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A1334)                                                                                              | None — handoff                                                                                                | Documentation                                |
| 01 Design System / 1:2            | [2:4014](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4014) — 1440×4923                                                                                    | Dev component gallery (proposed)                                                                              | Phase 1 foundation                           |
| 02 Dashboard / 1:3                | [10:485](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=10%3A485)                                                                                                | /dashboard                                                                                                    | P0; history P1, risk/attribution P2          |
| 03 Holdings / 1:4                 | [27:390](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=27%3A390)                                                                                                | /holdings                                                                                                     | P0                                           |
| 04 Asset Detail / 1:5             | [32:143](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=32%3A143)                                                                                                | /holdings/:instrumentId                                                                                       | P0; Watchlist action P1                      |
| 05 Performance / 1:6              | [39:2](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=39%3A2)                                                                                                    | /performance                                                                                                  | P1; alpha/volatility P2                      |
| 06 Risk & Analytics / 1:7         | [45:423](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=45%3A423)                                                                                                | /analytics                                                                                                    | P2                                           |
| 07 Transactions / 1:8             | [47:2](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=47%3A2)                                                                                                    | /transactions                                                                                                 | P0; portfolio CSV P1                         |
| 08 Tax / 1:9                      | [50:2](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=50%3A2)                                                                                                    | /tax                                                                                                          | P2                                           |
| 09 Watchlist / 1:10               | [53:2](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=53%3A2)                                                                                                    | /watchlist                                                                                                    | P1 assigned; model/API pending               |
| 10 Settings / 1:11                | [54:50](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=54%3A50)                                                                                                  | /settings                                                                                                     | P0 subset; 2FA/sessions/alerts P1; digest P2 |
| 11 Auth / 55:50                   | [57:282](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A282)                                                                                                | /auth/login (extensions /register, /verify-email, /forgot-password, /reset-password, /session-expired, /demo) | P0; Google P2; TOTP P1                       |
| 12 Onboarding / 55:51             | [57:301](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A301)                                                                                                | /onboarding                                                                                                   | P0 manual; CSV P1                            |
| 13 News / 55:52                   | [57:21](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A21), [57:335](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A335)   | /news                                                                                                         | P0; sentiment P1                             |
| 14 AI Chat / 55:53                | [57:426](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A426)                                                                                                | /assistant                                                                                                    | P0 read-only; writes P1; risk tools P2       |
| 15 Goals / 55:54                  | [57:112](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A112), [57:511](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A511) | /goals                                                                                                        | P1                                           |
| 16 Alerts & Notifications / 55:55 | [57:193](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A193), [57:592](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A592) | /alerts                                                                                                       | P1; digest P2                                |

### 02 Dashboard

Root(s): [10:485](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=10%3A485). Route: `/dashboard`. Tier: **P0; history P1, risk/attribution P2**.

Observed reusable instances: Folio/Navigation item; Folio/Select; Folio/Search input; Folio/Button/Icon-only; Folio/Button/Tertiary; Folio/Data status; Folio/Tab; Table header; Table row / density.

Observed variable names: `surface/canvas`, `border/default`, `space/24`, `text/primary`, `space/4`, `space/12`, `radius/none`, `surface/selected`, `accent/primary`, `text/secondary`, `space/20`, `surface/base`, `space/8`, `radius/control`, `text/muted`, `surface/raised`, `radius/full`, `status/positive`. Text-style references and representative node-level sizing/padding/bindings are in layout evidence. 74 auto-layout nodes / 17 nodes without auto-layout; 70 styled / 50 unstyled text nodes; 240 bound / 6 literal fill/stroke occurrences. Counts are occurrences, not unique tokens. Core constraint patterns are MIN/MIN and mostly fixed desktop sizing; they do not establish mobile behavior.

Data requirements: Server valuation, costs, realized/unrealized P&L, income, daily change, allocation, concentration, positions preview. P1 snapshots/TWR/benchmarks; P2 approved attribution/risk.

States present/missing: Current data badge and selected tabs; DS default preview rows. Missing zero-holdings/provider failures/partial totals/whole-screen loading and later-panel unavailable states.

Discrepancies: 17:297/426/459 later engines; 17:473 concentration exists; mismatched currency/weight columns. D01/D02/X02/X04/X09.

### 03 Holdings

Root(s): [27:390](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=27%3A390). Route: `/holdings`. Tier: **P0**.

Observed reusable instances: Folio/Navigation item; Folio/Select; Folio/Search input; Folio/Button/Icon-only; Folio/Button/Tertiary; Folio/Column header; Table row / density; Folio/Pagination item.

Observed variable names: `surface/canvas`, `border/default`, `space/24`, `text/primary`, `space/4`, `space/12`, `radius/none`, `text/secondary`, `surface/selected`, `accent/primary`, `space/20`, `surface/base`, `space/8`, `radius/control`, `text/muted`, `surface/raised`, `radius/full`, `status/positive`, `space/32`, `status/negative`, `text/disabled`, `space/16`, `radius/subtle`. Text-style references and representative node-level sizing/padding/bindings are in layout evidence. 62 auto-layout nodes / 23 nodes without auto-layout; 111 styled / 4 unstyled text nodes; 237 bound / 6 literal fill/stroke occurrences. Counts are occurrences, not unique tokens. Core constraint patterns are MIN/MIN and mostly fixed desktop sizing; they do not establish mobile behavior.

Data requirements: User-scoped positions search/filter/sort, asset-class/currency/sector metadata, Decimal strings, allocation.

States present/missing: Selected navigation and sort/pagination; default row instances. No dedicated selected-holding, zero results or failed quote state.

Discrepancies: All Accounts lacks model; sort header says Descending; exposure is asset class. D08/X02/X08.

### 04 Asset Detail

Root(s): [32:143](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=32%3A143). Route: `/holdings/:instrumentId`. Tier: **P0; Watchlist action P1**.

Observed reusable instances: Folio/Navigation item; Folio/Select; Folio/Search input; Folio/Button/Icon-only; Folio/Button/Tertiary; Breadcrumb; Folio/Financial delta; Folio/Button/Secondary; Folio/Button/Primary; Folio/Tab.

Observed variable names: `surface/canvas`, `border/default`, `space/24`, `text/primary`, `space/4`, `space/12`, `radius/none`, `text/secondary`, `surface/selected`, `accent/primary`, `space/20`, `surface/base`, `space/8`, `radius/control`, `text/muted`, `surface/raised`, `radius/full`, `status/positive`, `space/32`, `text/on-accent`, `border/subtle`. Text-style references and representative node-level sizing/padding/bindings are in layout evidence. 69 auto-layout nodes / 19 nodes without auto-layout; 42 styled / 76 unstyled text nodes; 215 bound / 6 literal fill/stroke occurrences. Counts are occurrences, not unique tokens. Core constraint patterns are MIN/MIN and mostly fixed desktop sizing; they do not establish mobile behavior.

Data requirements: Canonical instrument metadata, quote/24h or previous-close change, native/display currency, cost per unit, position value, ledger activity, provider history with actual coverage.

States present/missing: Breadcrumb, financial delta, selected tabs, record-action location. Missing history-empty/failure, unavailable metrics, transaction dialog.

Discrepancies: Trade copy, total vs average cost, custody metadata, USD-vs-INR and today-vs-24h. D13/X02/X05/X07.

### 05 Performance

Root(s): [39:2](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=39%3A2). Route: `/performance`. Tier: **P1; alpha/volatility P2**.

Observed reusable instances: Folio/Navigation item; Folio/Select; Folio/Search input; Folio/Button/Icon-only; Folio/Button/Tertiary.

Observed variable names: `surface/canvas`, `border/default`, `space/24`, `text/primary`, `space/4`, `space/12`, `radius/none`, `text/secondary`, `surface/selected`, `accent/primary`, `space/20`, `surface/base`, `space/8`, `radius/control`, `text/muted`, `surface/raised`, `radius/full`, `status/positive`, `status/negative`. Text-style references and representative node-level sizing/padding/bindings are in layout evidence. 14 auto-layout nodes / 42 nodes without auto-layout; 17 styled / 78 unstyled text nodes; 170 bound / 9 literal fill/stroke occurrences. Counts are occurrences, not unique tokens. Core constraint patterns are MIN/MIN and mostly fixed desktop sizing; they do not establish mobile behavior.

Data requirements: Snapshots/backfill, TWR/XIRR/CAGR, period returns, benchmark series in explicit currency/return convention.

States present/missing: Active period/benchmark, chart/table and methodology note; no observed separate loading/error state.

Discrepancies: No explicit XIRR card; benchmark scale/alpha/risk require methods. D03/X09.

### 06 Risk & Analytics

Root(s): [45:423](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=45%3A423). Route: `/analytics`. Tier: **P2**.

Observed reusable instances: Folio/Navigation item; Folio/Select; Folio/Search input; Folio/Button/Icon-only; Folio/Button/Tertiary.

Observed variable names: `surface/canvas`, `border/default`, `space/24`, `text/primary`, `space/4`, `space/12`, `radius/none`, `text/secondary`, `surface/selected`, `accent/primary`, `space/20`, `surface/base`, `space/8`, `radius/control`, `text/muted`, `surface/raised`, `radius/full`, `status/negative`, `border/subtle`, `surface/hover`. Text-style references and representative node-level sizing/padding/bindings are in layout evidence. 14 auto-layout nodes / 50 nodes without auto-layout; 17 styled / 98 unstyled text nodes; 231 bound / 8 literal fill/stroke occurrences. Counts are occurrences, not unique tokens. Core constraint patterns are MIN/MIN and mostly fixed desktop sizing; they do not establish mobile behavior.

Data requirements: Covariance volatility/drawdown/beta plus approved Sharpe/Sortino/VaR/correlation/scenario methods, window/source/freshness.

States present/missing: Risk summary/correlation/scenario tables; selected nav. No independent loading/insufficient-history/error states.

Discrepancies: Metrics beyond §4.3 and recovery definition. D03.

### 07 Transactions

Root(s): [47:2](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=47%3A2). Route: `/transactions`. Tier: **P0; portfolio CSV P1**.

Observed reusable instances: Folio/Navigation item; Folio/Select; Folio/Search input; Folio/Button/Icon-only; Folio/Button/Tertiary.

Observed variable names: `surface/canvas`, `border/default`, `space/24`, `text/primary`, `space/4`, `space/12`, `radius/none`, `text/secondary`, `surface/selected`, `accent/primary`, `space/20`, `surface/base`, `space/8`, `radius/control`, `text/muted`, `surface/raised`, `radius/full`, `status/positive`, `border/subtle`, `status/negative`. Text-style references and representative node-level sizing/padding/bindings are in layout evidence. 14 auto-layout nodes / 32 nodes without auto-layout; 17 styled / 130 unstyled text nodes; 234 bound / 6 literal fill/stroke occurrences. Counts are occurrences, not unique tokens. Core constraint patterns are MIN/MIN and mostly fixed desktop sizing; they do not establish mobile behavior.

Data requirements: User ledger filters/list/detail, BUY/SELL/DIVIDEND/SPLIT, native currency, historical FX, fees, void status/provenance.

States present/missing: Selected transaction detail, numbered pagination and methodology. No actual add/void-confirmation/state frame; CSV export visible.

Discrepancies: Order/settlement/market-order fields, inverted cash-flow signs and fees; §7 cursor conflict. D08/X02/X03/X07.

### 08 Tax

Root(s): [50:2](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=50%3A2). Route: `/tax`. Tier: **P2**.

Observed reusable instances: Folio/Navigation item; Folio/Select; Folio/Search input; Folio/Button/Icon-only; Folio/Button/Tertiary.

Observed variable names: `surface/canvas`, `border/default`, `space/24`, `text/primary`, `space/4`, `space/12`, `radius/none`, `text/secondary`, `surface/selected`, `accent/primary`, `space/20`, `surface/base`, `space/8`, `radius/control`, `text/muted`, `surface/raised`, `radius/full`. Text-style references and representative node-level sizing/padding/bindings are in layout evidence. 14 auto-layout nodes / 18 nodes without auto-layout; 17 styled / 202 unstyled text nodes; 69 bound / 261 literal fill/stroke occurrences. Counts are occurrences, not unique tokens. Core constraint patterns are MIN/MIN and mostly fixed desktop sizing; they do not establish mobile behavior.

Data requirements: FIFO realized lots, jurisdiction/financial-year and effective-dated rule engine, estimate reports/export.

States present/missing: Summary/table/report panels and estimate notes. No jurisdiction/rule-validation states.

Discrepancies: Prototype rule/date samples inconsistent; literal fonts/colors extensive. D04/X01.

### 09 Watchlist

Root(s): [53:2](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=53%3A2). Route: `/watchlist`. Tier: **P1 assigned by user; model/API pending**.

Observed reusable instances: Folio/Navigation item; Folio/Select; Folio/Search input; Folio/Button/Icon-only; Folio/Button/Tertiary.

Observed variable names: `surface/canvas`, `border/default`, `space/24`, `text/primary`, `space/4`, `space/12`, `radius/none`, `text/secondary`, `surface/selected`, `accent/primary`, `space/20`, `surface/base`, `space/8`, `radius/control`, `text/muted`, `surface/raised`, `radius/full`. Text-style references and representative node-level sizing/padding/bindings are in layout evidence. 14 auto-layout nodes / 18 nodes without auto-layout; 17 styled / 228 unstyled text nodes; 69 bound / 419 literal fill/stroke occurrences. Counts are occurrences, not unique tokens. Core constraint patterns are MIN/MIN and mostly fixed desktop sizing; they do not establish mobile behavior.

Data requirements: Proposed user watchlist/items with canonical instruments, prices/history, permitted movers universe and sourced notes.

States present/missing: Selected item, chart/table/movers/notes; absent empty/errors and editing flow.

Discrepancies: Cover says P1 but specification untiered; chart metrics and market notes need approved scope. D13/X01.

### 10 Settings

Root(s): [54:50](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=54%3A50). Route: `/settings`. Tier: **P0 subset; 2FA/sessions/alerts P1; digest P2**.

Observed reusable instances: Folio/Navigation item; Folio/Select; Folio/Search input; Folio/Button/Icon-only; Folio/Button/Tertiary.

Observed variable names: `surface/canvas`, `border/default`, `space/24`, `text/primary`, `space/4`, `space/12`, `radius/none`, `text/secondary`, `surface/selected`, `accent/primary`, `space/20`, `surface/base`, `space/8`, `radius/control`, `text/muted`, `surface/raised`, `radius/full`. Text-style references and representative node-level sizing/padding/bindings are in layout evidence. 14 auto-layout nodes / 46 nodes without auto-layout; 17 styled / 53 unstyled text nodes; 68 bound / 102 literal fill/stroke occurrences. Counts are occurrences, not unique tokens. Core constraint patterns are MIN/MIN and mostly fixed desktop sizing; they do not establish mobile behavior.

Data requirements: Profile/account, initial base currency/FIFO, preferences, user data export/delete; later notification/security settings.

States present/missing: Theme and number-format options, digest/security rows; no account-delete or full save/error flows.

Discrepancies: Persist preferences; scope currency change, export types and unavailable controls. D07/X03/X07.

### 11 Auth

Root(s): [57:282](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A282). Route: `/auth/login (extensions /register, /verify-email, /forgot-password, /reset-password, /session-expired, /demo)`. Tier: **P0; Google P2; TOTP P1**.

Observed reusable instances: none — screen content consists of literal frames/text, so reuse must be reconstructed from the audited DS and reviewed.

Observed variable names: none; literal Dark paints require canonical DS mapping. Text-style references and representative node-level sizing/padding/bindings are in layout evidence. 0 auto-layout nodes / 6 nodes without auto-layout; 0 styled / 13 unstyled text nodes; 0 bound / 24 literal fill/stroke occurrences. Counts are occurrences, not unique tokens. Core constraint patterns are MIN/MIN and mostly fixed desktop sizing; they do not establish mobile behavior.

Data requirements: Authenticated email/password flow, rate limit/CSRF, verification/reset tokens, demo isolation.

States present/missing: Single sign-in form; Forgot and Google text/button; demo is text. Missing register/verify/reset/validation/expiry/2FA frames.

Discrepancies: No components/styles/bindings; Google conflicts P2. D05/X01/X07.

### 12 Onboarding

Root(s): [57:301](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A301). Route: `/onboarding`. Tier: **P0 manual; CSV P1**.

Observed reusable instances: none — screen content consists of literal frames/text, so reuse must be reconstructed from the audited DS and reviewed.

Observed variable names: none; literal Dark paints require canonical DS mapping. Text-style references and representative node-level sizing/padding/bindings are in layout evidence. 0 auto-layout nodes / 12 nodes without auto-layout; 0 styled / 22 unstyled text nodes; 0 bound / 45 literal fill/stroke occurrences. Counts are occurrences, not unique tokens. Core constraint patterns are MIN/MIN and mostly fixed desktop sizing; they do not establish mobile behavior.

Data requirements: Account stage status, default portfolio INR/FIFO, instrument search/manual ledger, review, real data status.

States present/missing: Only portfolio stage rendered, Account→Portfolio→Transactions→Review rail, static degraded notice, CSV option.

Discrepancies: Manual transaction and review missing; CSV hidden in P0. D06/X01/X07.

### 13 News

Root(s): [57:21](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A21), [57:335](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A335). Route: `/news`. Tier: **P0; sentiment P1**.

Observed reusable instances: none — screen content consists of literal frames/text, so reuse must be reconstructed from the audited DS and reviewed.

Observed variable names: none; literal Dark paints require canonical DS mapping. Text-style references and representative node-level sizing/padding/bindings are in layout evidence. 0 auto-layout nodes / 68 nodes without auto-layout; 0 styled / 108 unstyled text nodes; 0 bound / 240 literal fill/stroke occurrences. Counts are occurrences, not unique tokens. Core constraint patterns are MIN/MIN and mostly fixed desktop sizing; they do not establish mobile behavior.

Data requirements: Permitted RSS metadata, real symbol tags, news cursor/search/source filters, portfolio relevance, as-of; source article links.

States present/missing: Selected For You tab, feed/list and selected article detail, freshness/demo banner; missing empty/error/offline states.

Discrepancies: For You/Market vs General/Portfolio, searched sources not all specified feeds, Saturday Market Open copy static; duplicate roots. D09/X01/X05.

### 14 AI Chat

Root(s): [57:426](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A426). Route: `/assistant`. Tier: **P0 read-only; writes P1; risk tools P2**.

Observed reusable instances: none — screen content consists of literal frames/text, so reuse must be reconstructed from the audited DS and reviewed.

Observed variable names: none; literal Dark paints require canonical DS mapping. Text-style references and representative node-level sizing/padding/bindings are in layout evidence. 0 auto-layout nodes / 30 nodes without auto-layout; 0 styled / 48 unstyled text nodes; 0 bound / 110 literal fill/stroke occurrences. Counts are occurrences, not unique tokens. Core constraint patterns are MIN/MIN and mostly fixed desktop sizing; they do not establish mobile behavior.

Data requirements: Owned conversations/messages, actual authenticated tool calls, numeric facts/currency/as-of, validated response, supported tool cards.

States present/missing: READ ONLY label, rendered response, suggested prompts, grounding panel, advice guardrail; missing streaming/failure/cancel/confirmation states.

Discrepancies: Sharpe/performance/risk sample cards unsupported P0; no styles/bindings. D10/X01/X06.

### 15 Goals

Root(s): [57:112](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A112), [57:511](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A511). Route: `/goals`. Tier: **P1**.

Observed reusable instances: none — screen content consists of literal frames/text, so reuse must be reconstructed from the audited DS and reviewed.

Observed variable names: none; literal Dark paints require canonical DS mapping. Text-style references and representative node-level sizing/padding/bindings are in layout evidence. 0 auto-layout nodes / 68 nodes without auto-layout; 0 styled / 90 unstyled text nodes; 0 bound / 220 literal fill/stroke occurrences. Counts are occurrences, not unique tokens. Core constraint patterns are MIN/MIN and mostly fixed desktop sizing; they do not establish mobile behavior.

Data requirements: Owned goal target/date, optional portfolio, simulator and approved status trajectory; decimal amounts.

States present/missing: On-track/at-risk cards and All Portfolios context; no association edit or validation states.

Discrepancies: Summary's multiple-per-goal portfolios not evidenced; overlapping duplicate roots. D11/X01.

### 16 Alerts & Notifications

Root(s): [57:193](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A193), [57:592](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=57%3A592). Route: `/alerts`. Tier: **P1; digest P2**.

Observed reusable instances: none — screen content consists of literal frames/text, so reuse must be reconstructed from the audited DS and reviewed.

Observed variable names: none; literal Dark paints require canonical DS mapping. Text-style references and representative node-level sizing/padding/bindings are in layout evidence. 0 auto-layout nodes / 64 nodes without auto-layout; 0 styled / 108 unstyled text nodes; 0 bound / 232 literal fill/stroke occurrences. Counts are occurrences, not unique tokens. Core constraint patterns are MIN/MIN and mostly fixed desktop sizing; they do not establish mobile behavior.

Data requirements: Owned typed alert conditions/currency, crossing/last evaluation, deduped notification cursor, provider freshness, audit metadata.

States present/missing: Price/portfolio/provider notices, degraded suppression panel and recurring digest; missing creation/edit/failed-delivery states.

Discrepancies: Transaction anomaly vs market anomaly and daily vs weekly digest; duplicate roots. D12/X01.

## Design System component inventory

**26 families** = 21 component sets plus 5 standalone components, containing **119 COMPONENT nodes** on the DS page. Dashboard shell component 10:485 is separate. Build shared primitives once; migrate duplicate row representations to one shared row API retaining observed densities.

| Figma family                                      | Node                                                                                          | Component count | Actual variant dimensions / properties                                                            |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------- |
| Folio/Button/Primary                              | [2:4893](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4893) | 10              | State: Default, Hover, Pressed, Focus, Disabled; Size: Default, Compact; Icon: None; 1 text props |
| Folio/Button/Secondary                            | [2:4894](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4894) | 10              | State: Default, Hover, Pressed, Focus, Disabled; Size: Default, Compact; Icon: None; 1 text props |
| Folio/Button/Tertiary                             | [2:4895](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4895) | 10              | State: Default, Hover, Pressed, Focus, Disabled; Size: Default, Compact; Icon: None; 1 text props |
| Folio/Button/Destructive                          | [2:4896](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4896) | 10              | State: Default, Hover, Pressed, Focus, Disabled; Size: Default, Compact; Icon: None; 1 text props |
| Folio/Button/Icon-only                            | [7:153](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=7%3A153)   | 10              | State: Default, Hover, Pressed, Focus, Disabled; Size: Default, Compact; Icon: Only; 0 text props |
| Folio/Size and icon button                        | [2:4879](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4879) | 3               | State: Default; Size: Compact, Large, Default; Icon: None, Leading; 4 text props                  |
| Folio/Text input                                  | [2:4880](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4880) | 6               | State: Default, Hover, Focus, Error, Disabled, Read only; 6 text props                            |
| Folio/Select                                      | [7:88](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=7%3A88)     | 6               | State: Default, Hover, Focus, Error, Disabled, Read only; 3 text props                            |
| Folio/Search input                                | [7:109](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=7%3A109)   | 6               | State: Default, Hover, Focus, Error, Disabled, Read only; 3 text props                            |
| Folio/Numeric input/State=Filled, Unit=Percent    | [2:4831](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4831) | 1               | Standalone; no full state matrix; 2 text props                                                    |
| Folio/Checkbox                                    | [2:4881](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4881) | 4               | State: Unchecked, Checked, Indeterminate, Disabled; 1 text props                                  |
| Folio/Radio                                       | [2:4882](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4882) | 3               | State: Unselected, Selected, Disabled; 1 text props                                               |
| Folio/Switch                                      | [2:4883](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4883) | 3               | State: Off, On, Disabled; 1 text props                                                            |
| Folio/Navigation item                             | [2:4884](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4884) | 4               | State: Default, Hover, Selected, Disabled; 1 text props                                           |
| Folio/Tab                                         | [2:4885](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4885) | 4               | State: Selected, Default, Hover, Disabled; 1 text props                                           |
| Folio/Breadcrumb/State=Default                    | [2:4850](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4850) | 1               | Standalone; no full state matrix; 2 text props                                                    |
| Folio/Pagination item                             | [2:4886](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4886) | 5               | State: Disabled, Default, Selected, Hover; Type: Arrow, Page; 3 text props                        |
| Folio/Financial value                             | [2:4887](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4887) | 4               | State: Positive, Negative, Flat, Unavailable; Format: Currency; 15 text props                     |
| Folio/Financial delta                             | [2:4888](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4888) | 4               | State: Positive, Negative, Flat, Unavailable; Format: Percent; 4 text props                       |
| Folio/Data status                                 | [2:4889](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4889) | 3               | State: Current, Stale, Unavailable; 1 text props                                                  |
| Folio/Table header/State=Default, Density=Compact | [2:4867](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4867) | 1               | Standalone; no full state matrix; 7 text props                                                    |
| Folio/Table row                                   | [2:4890](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4890) | 4               | State: Default, Hover, Selected, Disabled; Density: Compact; 8 text props                         |
| Folio/Table summary/State=Default                 | [2:4872](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4872) | 1               | Standalone; no full state matrix; 4 text props                                                    |
| Folio/Table row /State=Default, Density=Default   | [2:4873](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4873) | 1               | Standalone; no full state matrix; 8 text props                                                    |
| Folio/Column header                               | [2:4891](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4891) | 3               | State: Unsorted, Ascending, Descending; 1 text props                                              |
| Folio/Content                                     | [2:4892](https://www.figma.com/design/0QNLyxaAB3EJUo4llSttjk/Folio---design?node-id=2%3A4892) | 2               | State: Empty, Loading; 2 text props                                                               |

Buttons have Default/Hover/Pressed/Focus/Disabled at 36px and Compact 32px, while the legacy Size/icon showcase is only three combinations. Text/Select/Search have six states including Error/Readonly. Checkbox/Radio/Switch state coverage is partial; do not claim a complete keyboard/focus/error matrix from their presence. Financial value/delta have Positive/Negative/Flat/Unavailable; Data status Current/Stale/Unavailable; Content only Empty/Loading. Pagination and table density variants are partial.

Core shell measurements: sidebar 220px; workspace 1220px; top bar 56px; main 1220×968, content padding [28,32,28,32]. 28px has no dimensions variable. Main chart/table bounds and 10px cell gaps likewise need traced geometry roles. Shell 10:485 includes Dashboard content; planned React shell must expose content slots while preserving geometry. News/AI/Alerts navigation entries on core screens are literal frames (57:782/784/786) while original nav entries are instances. Never invent icons not present without approval.

No shared dialog/confirmation/toast/data-error system was found. These are required extensions, not evidence that those states were designed. “Execute trade” and “Close position” are default button text properties, conflicting with information-only product behavior (X02).

## Token and typography plan

Extracted 49 variables in 3 collections; all variable scopes are ALL_SCOPES and codeSyntax maps are empty. No variable aliases were found in valuesByMode. Provenance must include collection IDs/mode IDs to avoid collisions.

| Collection                             | ID                          | Modes                    | Variables | Planned treatment                                                     |
| -------------------------------------- | --------------------------- | ------------------------ | --------- | --------------------------------------------------------------------- |
| Folio · Semantic colors                | VariableCollectionId:2:4938 | Dark (2:2), Light (13:1) | 23        | Canonical export, read directly from MCP                              |
| Folio · Dimensions                     | VariableCollectionId:2:4939 | Foundation (2:3)         | 17        | Canonical export, read directly from MCP                              |
| Folio · Shell appearance compatibility | VariableCollectionId:13:50  | Existing shell (13:0)    | 9         | Legacy duplicate names; preserve as evidence, avoid selecting by name |

Actual semantic values (extracted, not manually selected): the reference palette listed in §0A.5 matches the corresponding semantic variables. Additional semantic background/on-accent variables and the legacy compatibility collection are preserved in raw evidence; the latter has duplicate names and differing legacy colors and must not override the canonical palette by name.

| Variable              | ID                | Dark    | Light   |
| --------------------- | ----------------- | ------- | ------- |
| surface/canvas        | VariableID:2:4940 | #080808 | #F7F7F5 |
| surface/base          | VariableID:2:4941 | #101010 | #FFFFFF |
| surface/raised        | VariableID:2:4942 | #151515 | #F2F2EF |
| surface/hover         | VariableID:2:4943 | #1B1B1B | #EBEBE7 |
| border/default        | VariableID:2:4944 | #2B2B2B | #D3D3CE |
| border/strong         | VariableID:2:4945 | #3A3A3A | #B8B8B2 |
| text/primary          | VariableID:2:4946 | #F5F5F5 | #111111 |
| text/secondary        | VariableID:2:4947 | #B5B5B5 | #454545 |
| text/muted            | VariableID:2:4948 | #7A7A7A | #737373 |
| text/disabled         | VariableID:2:4949 | #555555 | #A3A3A3 |
| accent/primary        | VariableID:2:4950 | #D8A900 | #B58A00 |
| surface/selected      | VariableID:2:4951 | #242424 | #E5E3DA |
| status/positive       | VariableID:2:4952 | #3FA66B | #217A4A |
| status/negative       | VariableID:2:4953 | #E05252 | #C73535 |
| status/warning        | VariableID:2:4954 | #D8A900 | #A87500 |
| status/positive-bg    | VariableID:2:4955 | #10271C | #EAF5EE |
| status/negative-bg    | VariableID:2:4956 | #2A1515 | #FBECEC |
| status/warning-bg     | VariableID:2:4957 | #29220E | #F8F1D9 |
| accent/hover          | VariableID:7:26   | #E5B800 | #966F00 |
| accent/pressed        | VariableID:7:27   | #BD9200 | #795900 |
| border/subtle         | VariableID:13:60  | #1A1A1A | #E7E7E3 |
| text/on-accent        | VariableID:13:61  | #111111 | #111111 |
| text/on-accent-strong | VariableID:13:364 | #111111 | #FFFFFF |

Dimension values: space/2=2; space/4=4; space/8=8; space/12=12; space/16=16; space/24=24; space/32=32; space/48=48; radius/none=0; radius/subtle=2; radius/control=6; radius/panel=8; radius/full=999; space/20=20; space/40=40; space/64=64; radius/large=12.

Eight text styles; no paint/effect/grid styles were returned. These absences are not permission to add shadows or decorative styling.

| Style              | Font                  | Size / line height |
| ------------------ | --------------------- | ------------------ |
| Folio/type/title   | Inter Semi Bold       | 32 / 38px          |
| Folio/type/section | Inter Semi Bold       | 18 / 24px          |
| Folio/type/heading | Inter Semi Bold       | 15 / 20px          |
| Folio/type/body    | Inter Regular         | 14 / 20px          |
| Folio/type/compact | Inter Medium          | 13 / 18px          |
| Folio/type/caption | Inter Medium          | 11 / 14px          |
| Folio/type/numeric | IBM Plex Mono Regular | 13 / 18px          |
| Folio/type/metric  | IBM Plex Mono Medium  | 24 / 32px          |

Phase 1 implemented pipeline: re-runnable read-only MCP sync → versioned provenance JSON → generated CSS custom properties under `data-theme=dark|light` → Tailwind theme mapping; chart colors and shared primitives consume identical tokens. Numeric values use self-hosted IBM Plex Mono/tabular figures/right alignment; UI text self-hosted Inter. Geometry missing variables gets a generated, source-node-derived role in the token package, with the deviation logged, never a screen literal. Normalize exact literal matches first; do not arbitrarily round Figma spacing/type. Match fonts to audited style weights; font license distribution must be preserved.

Core pages 02–10 select Dark explicitly; all product frames are Dark references. **No separate Light, mobile or tablet product frame was found**. Dark/Light semantic modes are genuine, but Light fidelity cannot be claimed against a missing Light product reference. X01/D14 were explicitly approved for derivation; the resulting Light/responsive layouts remain flagged for design review.

## Actual contrast audit

Opaque sRGB relative luminance used `(Llighter+0.05)/(Ldarker+0.05)`. [Matrix](evidence/token-contrast.json) covers semantic text/status/accent against all five surfaces in both modes. Structural page audit pairs text with nearest ancestor fill; clipping/sibling backgrounds, transparency, hover composition and focus indicators need render-time verification. This is not an exhaustive WCAG certificate. Normal small text needs 4.5:1; inactive-control exceptions do not excuse ordinary captions.

| Actual pair                        | Dark ratio | Light ratio | Finding                                                        |
| ---------------------------------- | ---------- | ----------- | -------------------------------------------------------------- |
| text/muted / surface/base          | 4.433      | 4.742       | Dark normal-text failure                                       |
| text/muted / surface/raised        | 4.254      | 4.228       | Both fail                                                      |
| text/muted / surface/selected      | 3.616      | 3.688       | Both fail                                                      |
| accent/primary / surface/selected  | see matrix | 2.474       | Light selected nav 13px fails                                  |
| status/negative / surface/base     | 4.982      | 5.264       | Both pass; spec's approximate Dark-base estimate is inaccurate |
| status/negative / surface/selected | 4.064      | 4.094       | Both fail small text                                           |
| status/warning / surface/base      | see matrix | 4.031       | Light warning small text fails                                 |

Examples: DS selected navigation 2:4528 / Dashboard I10:400;2:4528, search 7:92, stale label 2:4640, Auth placeholder 57:289 (literal ratio 4.073). Dark warning and accent share gold; warning requires icon/label, not hue alone. Typography audit flagged Inter financial values on Watchlist (53:1496) and Goals; heuristic hits like “INR ₹” labels are not automatically numeric-font defects. Existing source tokens remain unchanged. D15 approved stronger existing semantic text-role substitutions while preserving the source palette; Phase 1 records their application.

## Discrepancy register

[DECISIONS.md](DECISIONS.md) verifies **all fifteen §0A.7 items D01–D15** against actual nodes and gives options/defaults/timing. Additional X01–X10 capture DS bindings/duplicate references, trading and wrong financial labels, ledger/schema gaps, missing-data/day-change/FX semantics, provider history/freshness, grounding-vs-streaming, missing workflows, unsupported search/account filters, benchmark/tier conflicts and P1 metals/CSV semantics. On 2026-10-04 the user confirmed D01/D02/D05–D10 P0 scope/D13–D15/X01/X06 and O01 in principle; only that explicit scope is approved. Other details remain pending. Phase 1 implements the authorized foundation using those approvals; Figma remains unchanged.

## Not in Figma — added

**Phase 1 additions:** developer gallery composition, signed-out/no-portfolio utilities, unavailable route copy, native form semantics, accessible existing-token text aliases and derived Light/responsive shell at 1024/720px. These reuse the source primitives and semantic modes. Provenance, rationale and captures are in [Phase 1 evidence](PHASE_1_EVIDENCE.md); user design review remains pending. The following product extensions remain planned:

| Extension                                                                                                   | Tier / phase | Existing language to reuse                                          |
| ----------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------------- |
| Register, verify/resend, forgot/reset, expired session, full validation/CSRF/rate-limit messaging           | P0 / 2       | TextInput, primary/tertiary buttons, Content, DataStatus            |
| Manual transaction add, split/dividend forms, FX override, void confirmation and audit reason               | P0 / 3       | Select/numeric/text inputs, destructive button, table/detail styles |
| Onboarding manual entry/review and usable isolated demo entry                                               | P0 / 2–3     | Auth/onboarding layout + input/table primitives                     |
| Privacy account export/delete, currency-lock notice, preference-save feedback                               | P0 / 2–3     | Settings typography/forms, destructive action pattern               |
| Unavailable routes/panels, no positions/results, provider failure/partial valuation/as-of and market states | P0 / 1–4     | Content Empty/Loading, FinancialValue Unavailable, DataStatus       |
| News source failure/empty/offline/search, real symbol relevance                                             | P0 / 4       | News structure, tabs/search/status/content                          |
| AI tool progress/cancel/grounding retry/fallback and safe validated streaming                               | P0 / 5       | Chat layout, status/content, table/data-card language               |
| Light theme product references and tablet/mobile layouts                                                    | P0 onward    | Existing semantic modes/DS, reviewed responsive adaptations         |
| Goal edit/status, alert edit/currency/kinds, CSV dry-run/import errors                                      | P1 / 7       | Inputs/tables/status/confirmation extensions                        |
| TOTP challenge/session revoke, AI pending-action confirmation card                                          | P1 / 8       | Existing form/destructive/status patterns                           |

No extension implies authorization to write to Figma. Any actual Figma modification requires a separate explicit request.

## Fidelity status

| Implemented surface                   | Live source and viewport                                            | Actual recorded checks                                                                                                                                                                                 | Remaining review                                                                                                                   |
| ------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Application shell / unavailable route | Sidebar10:396, TopBar10:453;1440×1024; Dark and derived Light       | 220px sidebar,56px top bar, source navigation/icon treatment, semantic palette/fonts, own both-theme captures                                                                                          | Light/responsive references absent; unavailable copy and native semantics require design review                                    |
| Component gallery / shared primitives | DS2:4014,26 families/119 states;1440×1024 captures and full gallery | All119 render; each button fill compared to source binding; representative field/card/nav/tab/table dimensions and selected edges; IBM Plex Mono; zero measured axe violations; keyboard/mobile checks | Developer gallery composition differs from the DS documentation board; captures are provisional and no Figma pixel-diff is claimed |

Commands, source provenance, measured contrast policy, findings/fixes and screenshots are in [Phase 1 evidence](PHASE_1_EVIDENCE.md). No Figma file was modified. Formal hosted CI was unverified at that earlier boundary; later hosted results are recorded separately.

The Phase 1 shell and component gallery have been implemented and checked locally in both themes: 119 rendered specimens, source-button fills, representative exact geometry, typography, keyboard behavior and zero axe violations in measured states. [Evidence and captures](PHASE_1_EVIDENCE.md) distinguish automated checks from design review. Light/responsive layouts and our own captures are provisional; no approved screenshot baseline or Figma pixel-diff is claimed. Every product-screen fidelity gate remains **NOT RUN**. Before each screen build, re-inspect the approved canonical live node; compare our render at 1440×1024 for layout, density, typography, tokens, reuse and all states in both themes. Record derived Light limitations and approved deviations, then establish our own approved Playwright screenshot baselines. Recheck token-pair contrast and complete focus/keyboard/accessibility coverage on rendered states. Phase 0 observations must not become invented fidelity passes.

## Phase 2 targeted visual correction plan — 2026-10-04

At the correction-request boundary, engineering acceptance was provisional and visual approval was pending. The requested correction pass is now CLOSED/APPROVED by the user, as recorded above. Phase 1 design review stays CLOSED/APPROVED, including derived Light/mobile and the inline mobile menu. This work does not reopen that foundation, change its generated tokens/components/responsive CSS or replace approved captures. Figma remains read-only; Phase 3 is not authorized.

Before coding, connected MCP `get_design_context` and its screenshots were inspected for Settings **54:50** and DS Primary Disabled **2:4804**. Settings sources confirm title **54:517 = 24px/33.6px**, Profile section **54:532 = 17px/23.8px**, profile **54:535 = 891×142**, avatar **54:536 = 48px/4px radius/1px default border**, Edit **54:540 = 114×29/4px radius**, Save **54:595 = 132×29/4px radius**, native-field reference **54:550 = 34px/4px radius**, and selected section indicator **54:523 = 3×35px**. No new static asset is needed for these corrections; existing approved shell assets are untouched.

Plan: add traced Settings-only geometry roles to the Phase 2 auth token extension; restore source title/section sizes, compact action geometry, panel/avatar treatment and selection marker. Remove nested form dividers. Use a desktop avatar/identity/action grid and at the existing mobile breakpoint put Edit on a separate row; keep identity type sizes and normal word boundaries. Long single-line names may ellipsize, retaining their complete accessible text/title, rather than fragmenting characters. Metadata/email may wrap when necessary. Replace deletion field errors with explicit product copy and give the long destructive action its intrinsic width, bounded by its container. Pass `state=Disabled` while the auth mutation is pending, using the existing DS variant without editing the shared Button or palette.

Intentional differences to retain and verify: mobile actions keep the existing 36px target for touch/focus; desktop native form fields follow the source 34px height while action text remains the established readable 13px compact role rather than shrinking to prototype 11px. Persistent form labels/metadata retain existing 11px roles; longer verified-account context can grow the profile beyond its 142px minimum. Functional account/password/privacy forms remain normal-flow content without the prototype's fixed 803px clip; they require additional content height. Dark/Light native preference selects remain accessible functional controls; System is outside the persisted Dark/Light contract and is not added in this correction. Stronger approved semantic text aliases remain for contrast; no palette edits. Light and all mobile product compositions remain derived, not Figma-approved. Paired dividers, unreadable ordinary identity text, technical deletion errors and wrapped permanent-action text are defects to remove, not retained deviations.

### Correction fidelity results and intentional remaining deviations

Verified against live **54:50**: Settings title24px/33.6px, Profile section17px/23.8px, desktop Edit114×29 and Save132×29 with4px corners, native inputs34px/4px corners, profile142px high, selected section row35px with3px marker, avatar48px/4px/1px default outline. Nested forms have no independent separators; one section boundary remains. At390px, identity has220px, unchanged name14px/context11px, Edit follows on its own row and profile height is229px. Default/mobile menu/confirmation measurements show no horizontal overflow or independent scrollers. Auth pending uses **2:4804** (base fill/default border/disabled text), native disabled plus aria-busy and “Please wait…”; the source has no loading/spinner variant, so no spinner is invented. Active Login geometry and the underlying Button are unchanged.

| Remaining source difference                                                                                                 | Exact reason / scope                                                                                                                                                                                                                                                                      |
| --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Settings actions13px compact text vs prototype11px; metadata/persistent labels11px vs prototype10px labels/12px values      | Keep established readable DS roles for real editable controls and account information; the requested correction does not shrink mobile identity typography. Native value text now uses DS compact13px instead of prior inherited14px.                                                     |
| Appearance/Security/Data working-form headings17px vs source54:559/584/589 uppercase11px captions                           | They introduce complete multi-control P0 forms, rather than the prototype's summary rows; retain a consistent visible second-level hierarchy using the inspected Profile section role54:532. No global type style is changed.                                                             |
| Mobile action/field height36px vs desktop source29px actions/34px fields                                                    | Preserve existing DS touch/focus target on derived mobile; corners remain the inspected4px. Desktop restores source heights.                                                                                                                                                              |
| Desktop profile893px wide vs source891px; page top84px vs source80px                                                        | Keep the approved Phase 1 fluid content grid/20px panel padding and28px shell main padding. Do not change foundation layout to force a2px panel-width or4px page-offset correction. Profile height matches142px for the measured identity; long data is allowed to grow rather than clip. |
| Save remains DS Primary gold fill vs source54:595 selected-fill/accent-text prototype control                               | A real persisted save is the primary mutation; reuse existing DS Primary2:4800 and its states. Keep approved readable Light on-accent treatment, rather than introduce a new one-off primary palette.                                                                                     |
| Dark/Light and number-format native selects vs source three theme buttons/single illustrative format control; System absent | Preserve working keyboard/native semantics and exact persisted Dark/Light + Indian/International contract; adding System behavior is outside this targeted visual correction.                                                                                                             |
| Extra account/password/export/delete/validation content and normal-flow page height vs803px fixed prototype panel           | Real P0 auth/privacy behavior requires these controls and error text. Clipping or independent scrolling would hide them; ordinary document scrolling remains. Permanent deletion uses intrinsic width (200px in measurements) with the same13px text, not smaller type.                   |
| Stronger semantic text roles/underlines/destructive primary text                                                            | Preserve approved D15 accessibility substitutions and explicit destructive/error wording. Source colors remain intact; errors never rely on hue alone.                                                                                                                                    |
| Registration, Light/mobile products, inline confirmation and progress labels have no exact source frame                     | Derived from existing DS/Phase 1 language. Long names can ellipsize without character fragmentation while full text remains in the DOM/title. Approved by the user's final product review; Light/mobile remain approved derived implementations, not Figma-approved.                      |

All six default captures and supplementary pending/error/confirmation/menu views were visually inspected. Twelve measured states passed axe with0 violations, overflow/scroll checks and relevant keyboard/focus assertions; this is bounded evidence, not a universal accessibility certificate or user visual approval. Commands/outputs/source contexts and unchanged-foundation proof are in [Phase 2 visual corrections](PHASE_2_VISUAL_CORRECTIONS.md). No Figma write or Phase 3 work occurred.

# Priority 3 derived transaction review — 2026-10-06

Priority2 engineering and visual review are CLOSED / APPROVED by explicit user review. Priority3 preserves the approved shell, DS tokens, type, spacing, focus, controls and prior baselines. Connected read-only Figma MCP refreshed actual Onboarding **57:301** code and screenshot; existing mappings remain Transactions **47:2**, DS inputs **2:4823**, buttons **2:4800**. No Figma writes or new source assets.

Resolved FX/mode/date/source, exact native/base effects, replayed before/after costs, expiry, revalidation and uncertain-response retry are **derived workflow composition**; no dedicated Figma frame exists. Light/mobile/tablet remain **DERIVED**, never Figma-approved. Existing description-list geometry and money typography are reused; mobile stacks in natural document flow. Long provenance and exact decimal values wrap readably without reducing established type sizes. Persistent labels, stronger existing text roles, visible keyboard focus, polite loading/status, alerts and DS disabled controls are retained accessibility substitutions. Review heading receives focus after response/change; Enter activates revalidation. Exact-value details expose full precision without a separate scrolling container.

Focused visual evidence and user approval are a separate gate. No approved captures are replaced. This implementation does not reopen Phase1/2/3 prior visual decisions.
