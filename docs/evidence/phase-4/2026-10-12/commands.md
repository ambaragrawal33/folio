# Actual local verification commands

All commands were run from the Folio workspace using existing local configuration; no production credentials or deployment. Logs in this directory contain results. Host Node24.19.0; pinned pnpm11.19.0 is invoked through npx because the installed global pnpm differs. TypeScript6.0.3 is unchanged.

```powershell
npx --yes pnpm@11.19.0 check
```

The full22-test browser run sets `FOLIO_E2E_STACK=1`, `FOLIO_E2E_DEMO=1`, `FOLIO_E2E_FIXTURE=1`, `FOLIO_E2E_JOBS=1`, `FOLIO_E2E_NEWS_LIVE=1`. Historical capture output is redirected to new `.local/phase-4/regression/{auth,domain,fixture,discovery,preview,asset,jobs,management}` paths via existing evidence switches. New News captures use `.local/phase-4/visual`; no baseline update flag.

```powershell
npx --yes pnpm@11.19.0 exec playwright test
$env:FOLIO_JOB_FAULTS='1'
$env:FOLIO_TEST_MONGODB_URI='mongodb://127.0.0.1:27017/?replicaSet=rs0&directConnection=true'
npx --yes pnpm@11.19.0 exec vitest run apps/api/tests/jobs.test.ts
$env:FOLIO_TEST_REDIS_URL='redis://127.0.0.1:6379'
npx --yes pnpm@11.19.0 exec vitest run apps/api/tests/providers.test.ts -t 'encrypts exact cached values'
node scripts/infrastructure-smoke.mjs
node scripts/auth-infrastructure-smoke.mjs
node scripts/domain-infrastructure-smoke.mjs
node scripts/local-fixture-smoke.mjs
node scripts/verify-dependencies.mjs
npx --yes pnpm@11.19.0 audit --json
docker build -f Dockerfile.release --target api-runtime -t folio-api-release:phase4 .
$env:FOLIO_RELEASE_IMAGE='folio-api-release:phase4'
node scripts/release-artifact-smoke.mjs
node scripts/scan-secrets.mjs
git diff --check
git ls-remote origin refs/heads/main refs/heads/codex/phase-3-domain refs/heads/codex/phase-4-news
```

Existing Compose normal/demo/fixture/jobs images were rebuilt and started with frozen dependencies; final `ps --format json` and HTTP/SMTP/replica-set checks were captured after outage restoration. Ignored read-only helpers additionally check actual News/source/job counts and compare all old Git PNG blobs plus protected source paths against d9b1adf. The ignored review helper serves only review.html and safe named PNGs on127.0.0.1:5408; Playwright verifies22 sections/all44 decoded images and creates MHTML. No source/page scraping or remote artifact upload.

Formatting/lint checks after documentation and the extra release-smoke assertion do not rerun or change financial logic. Final local commit uses the documented conventional workflow; no push/main merge is performed.
