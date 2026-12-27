# Animated local landing page

31 October 2026. User-authorized implementation of the selected Folio landing-page concept, including slow gold particles and scroll-responsive presentation. Local URL: `http://localhost:5173/`. This does not deploy Folio publicly.

## Entry points and content

`/` is now a public, lazy-loaded landing page outside the authenticated application shell. Sign in links to the existing `/auth/login`; Sign up/Create your account/Get started link to `/auth/register`. Existing registration, email verification, login and redirect to the owned `/dashboard` remain unchanged. Signed-in visitors see a direct Open dashboard action. The Folio logo in the app/auth screens returns home; the existing development-shell specimen remains unchanged. Existing protected routes continue to use AuthGate. The login introduction no longer advertises the unimplemented AI assistant.

The page implements the chosen dark/gold hero, orbital graphics, product showcase, capability sections, three-step introduction and closing action. Platform/Markets/How it works are real section anchors. Privacy links to the existing privacy page. An invented Terms page or dead Terms link was not added.

The product showcase is a labelled illustration with em-dash financial fields and an illustrative curve, not live account data, market prices or a performance promise. It contains no fake interactive app controls. The working application remains behind the real account actions. Anonymous landing rendering makes no portfolio/instrument/news/tax requests; existing session bootstrap can check its own refresh cookie. No private account information is rendered into the showcase, and no provider/data entitlement is newly activated.

The landing has its own scoped Dark appearance without changing the user's saved application theme. Its responsive layouts are derived from the selected concept and existing Folio palette/type roles. It is not a new Figma-approved frame. No Figma or protected screenshot write occurred.

## Motion

- Slow CSS/SVG orbital dots, drifting particles, a subtle grid and a breathing gold horizon. Native graphics require no external animation service, video or additional dependency.
- Passive scroll/resize observation, coalesced to one requestAnimationFrame, updates the product tilt/rise and orbital offset. Normal mouse-wheel scrolling is preserved; there is no scroll hijacking.
- IntersectionObserver triggers staggered position reveals once. Text stays at full contrast throughout, including during entrances. Missing observer support leaves content available.
- Pause motion freezes the decorative loops and disables scroll motion. System reduced-motion preference disables animation automatically, including when that preference changes. Background-tab visibility pauses loops and frame work. Observer/listener/frame cleanup restores the page's scrolling behavior when navigating into the app.
- Keyboard focus, a working skip-to-content target and labelled controls remain available. No action depends on hover or motion.

## Actual verification

Ignored evidence: `.local/landing/`. Final command logs and browser JSON in that directory are the measured source; historical phase tests were not rewritten.

Final full frontend regression:106 passed /15 suites,77.92s (`final-web-tests.log`); focused landing tests6/6 (`verified-unit-tests.log`). Strict typecheck, targeted ESLint and formatting passed. The final strict compiled build passed (`verified-build.log`), after correcting a test-library query option without weakening assertions. Landing assets:14.34kB JS /4.13kB gzip and18.59kB CSS /4.22kB gzip. Existing main bundle:674.43kB JS /200.12kB gzip. Readiness:landing/login/API/MailHog HTTP200, Mongo/Redis true (`health.json`). Browser findings are in `browser-evidence.json` and `final-browser.log`. No new dependency was introduced. The existing 500 kB application warning remains visible and unchanged in policy; landing JS/CSS are separate lazy-loaded assets. Backend/financial-core regression, opt-in outages, dependency audit, Gitleaks and the entire historical Playwright suite were not rerun for this frontend-only task.

Twelve actual browser states passed: 1440px hero and full page,1280px,768px,390px hero and full page,320px, reduced-motion desktop/mobile, real Sign in, real Registration and signed-in homepage. Each reported zero axe violations, horizontal overflow, unintended independent scrolling and page exceptions. Native orbital movement, scroll parallax, pause/resume, section reveal/anchors, system reduced motion and keyboard focus were verified. Actual desktop/mobile renders were inspected, including the visible illustrative-preview caption. The first contrast pass exposed text-fade contrast and the caption's shadow stacking; these were corrected before the final evidence. Animation checks use native running state rather than screenshot animation overrides.

Real services verified a fresh temporary registration, MailHog-delivered verification, normal login, owned dashboard redirect and signed-in dashboard link. Only that temporary account was privacy-erased afterward. No economic transaction or portfolio was created by this landing test. Existing owner accounts/holdings/history were preserved. Supplemental real-browser checks verified app/auth logo navigation home and keyboard skip-target focus. Anonymous business-data requests measured zero. Application theme preference remained unchanged by the Dark landing.

## Boundaries

No financial engine, ledger, receipt, valuation, provider, database schema or backend API was modified. No production email/hosting, public deployment, domain purchase, spending, AI work, Figma write, commit, push or history rewrite. The current normal local stack remains running. Existing unrelated working-tree changes were preserved.
