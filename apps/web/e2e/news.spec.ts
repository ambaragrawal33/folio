import { test, expect } from '@playwright/test';
import type { Page, APIRequestContext } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
test.skip(process.env['FOLIO_E2E_STACK'] !== '1', 'Real local stack required');
const evidence = process.env['FOLIO_NEWS_EVIDENCE_DIR'] ?? '.local/phase-4/visual';
const audits: unknown[] = [];
async function register(page: Page, request: APIRequestContext, base: string) {
  const email = 'news-' + Date.now() + '@example.test',
    password = 'A long isolated News verification passphrase!';
  await page.goto(base + '/auth/register?theme=dark');
  await page.getByLabel('Name', { exact: true }).fill('News Workflow Reviewer');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('If this address');
  let link = '';
  await expect
    .poll(async () => {
      const data = await (
        await request.get('http://127.0.0.1:8025/api/v2/messages?limit=100')
      ).json();
      const message = data.items.find(
        (m: { To: { Mailbox: string; Domain: string }[]; Content: { Body: string } }) =>
          m.To.some((to) => to.Mailbox + '@' + to.Domain === email),
      );
      link =
        (message?.Content.Body.replace(/=\r?\n/g, '').replace(/=3D/g, '=') ?? '').match(
          /http[^\s]+\/auth\/verify-email#token=[A-Za-z0-9_-]{43}/,
        )?.[0] ?? '';
      return Boolean(link);
    })
    .toBe(true);
  const parsed = new URL(link);
  await page.goto(base + parsed.pathname + parsed.hash);
  await page.getByRole('button', { name: 'Verify email', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Email verified');
  await page.goto(base + '/auth/login');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  const response = page.waitForResponse(
    (r) => r.url().endsWith('/auth/login') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  const session = await (await response).json();
  await page.getByRole('button', { name: 'Create portfolio', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Record transaction', exact: true })).toBeVisible();
  const list = await (
    await page.request.get(base + '/api/v1/portfolios', {
      headers: { Authorization: 'Bearer ' + session.accessToken },
    })
  ).json();
  return { token: session.accessToken as string, portfolioId: list.portfolios[0].id as string };
}
async function capture(page: Page, name: string, mode: string, detailFocus = false) {
  await mkdir(evidence, { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  if (detailFocus) await page.locator('.news-detail').scrollIntoViewIfNeeded();
  else await page.evaluate(() => window.scrollTo(0, 0));
  const geometry = await page.evaluate(() => ({
    viewport: innerWidth,
    scrollY,
    height: innerHeight,
    document: document.documentElement.scrollWidth,
    independentScroll: [...document.querySelectorAll('body *')]
      .filter(
        (e) =>
          ['auto', 'scroll'].includes(getComputedStyle(e).overflowY) &&
          e.scrollHeight > e.clientHeight,
      )
      .map((e) => e.className),
  }));
  expect(geometry.document).toBeLessThanOrEqual(geometry.viewport);
  expect(geometry.independentScroll).toEqual([]);
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(axe.violations).toEqual([]);
  audits.push({
    name,
    mode,
    geometry,
    axeViolations: axe.violations,
    sourceNodes: ['57:335', '57:377', '57:381', '57:390', '57:415'],
    derivation:
      name.includes('light') || geometry.viewport < 1440
        ? 'Derived responsive/theme composition; not Figma-approved'
        : 'Figma News composition, real capability/status content derived',
    accessibility:
      'Existing semantic tokens/focus controls, pressed labels, attributed new-tab links, status text; no color-only meaning',
  });
  await writeFile(evidence + '/browser-checks.json', JSON.stringify(audits, null, 2));
  await page.screenshot({ path: evidence + '/' + name + '.png', fullPage: true });
  await page.screenshot({ path: evidence + '/' + name + '-viewport.png' });
}
async function search(page: Page, text: string) {
  await page.getByRole('searchbox', { name: 'Search permitted headlines and snippets' }).fill(text);
  await page
    .getByRole('searchbox', { name: 'Search permitted headlines and snippets' })
    .press('Enter');
  await expect(page.locator('.news-feed')).toHaveAttribute('aria-busy', 'false');
}
test('normal fresh account sees real official news, truthful limited coverage, search/detail and responsive recovery', async ({
  page,
  request,
}) => {
  test.skip(
    process.env['FOLIO_E2E_NEWS_LIVE'] !== '1',
    'Opt-in real publisher smoke; deterministic fixture/regression tests remain independent of upstream uptime',
  );
  test.setTimeout(180000);
  const base = 'http://127.0.0.1:5173',
    session = await register(page, request, base);
  await page.goto(base + '/news?theme=dark');
  await expect(page.locator('.news-article').first()).toBeVisible();
  await expect(page.getByText(/Current live coverage:/)).toBeVisible();
  await expect(page.getByLabel('Synthetic news notice')).toHaveCount(0);
  const raw = await (
    await page.request.get(base + '/api/v1/news', {
      headers: { Authorization: 'Bearer ' + session.token },
    })
  ).json();
  expect(raw.fixture).toBe(false);
  expect(raw.items.length).toBeGreaterThan(0);
  expect(
    raw.items.every(
      (i: { sourceId: string; fixture: boolean; url: string }) =>
        ['federal-reserve', 'bls-cpi', 'bls-employment'].includes(i.sourceId) &&
        !i.fixture &&
        new URL(i.url).hostname ===
          (i.sourceId === 'federal-reserve' ? 'www.federalreserve.gov' : 'www.bls.gov'),
    ),
  ).toBe(true);
  await page.getByRole('combobox').selectOption('federal-reserve');
  await expect(page.locator('.news-article').first()).toBeVisible();
  await capture(page, 'real-market-dark-1440', 'Real Federal Reserve feed');
  await page.locator('.news-article-title').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Selected article' })).toBeFocused();
  await expect(page.getByRole('link', { name: /Read at source/ })).toHaveAttribute(
    'href',
    /^https:\/\/www.federalreserve.gov\//,
  );
  await capture(page, 'real-detail-dark-1440', 'Real Federal Reserve feed');
  await search(page, 'Federal Reserve');
  await expect(page.locator('.news-article').first()).toBeVisible();
  await capture(page, 'real-search-dark-1440', 'Real Federal Reserve feed');
  await search(page, 'no-such-news-unique-128374');
  await expect(page.getByText('No headlines match this search.')).toBeVisible();
  await capture(page, 'no-results-dark-1440', 'Real query; no fabricated headlines');
  await search(page, '');
  await page.getByRole('button', { name: 'Portfolio', exact: true }).click();
  await expect(page.getByText('No headlines match your currently held instruments.')).toBeVisible();
  await capture(page, 'empty-portfolio-dark-1440', 'Real no-owned-match state');
  await page.getByRole('button', { name: 'Market', exact: true }).click();
  await expect(page.locator('.news-article').first()).toBeVisible();
  await page.getByRole('combobox').selectOption('yahoo');
  await expect(page.getByText(/Live news sources are not enabled/)).toBeVisible();
  await capture(page, 'disabled-publisher-dark-1440', 'Actual disabled publisher');
  await page.getByRole('combobox').selectOption('');
  await expect(page.locator('.news-article').first()).toBeVisible();
  await page.goto(base + '/news?theme=light');
  await expect(page.locator('.news-article').first()).toBeVisible();
  await page.locator('.news-article-title').first().click();
  await expect(page.getByRole('link', { name: /Read at source/ })).toBeVisible();
  await capture(page, 'real-selected-light-1440', 'Real Federal Reserve feed');
  await page.setViewportSize({ width: 390, height: 844 });
  await capture(page, 'real-selected-light-390', 'Real Federal Reserve feed');
  await capture(
    page,
    'real-detail-focused-light-390',
    'Real Federal Reserve detail; focused below the feed in document flow',
    true,
  );
  const nav = page.getByRole('button', { name: 'Navigation' });
  await nav.focus();
  await page.keyboard.press('Enter');
  await expect(nav).toHaveAttribute('aria-expanded', 'true');
  expect((await page.locator('.topbar').boundingBox())!.height).toBe(56);
  await expect(page.locator('.portfolio-context')).toBeHidden();
  await capture(page, 'navigation-open-light-390', 'Real account; unchanged inline navigation');
  await page.keyboard.press('Escape');
  await expect(nav).toHaveAttribute('aria-expanded', 'false');
  await nav.click();
  await page.locator('#mobile-nav').getByRole('link', { name: 'Holdings', exact: true }).click();
  await expect(nav).toHaveAttribute('aria-expanded', 'false');
  await page.goto(base + '/news?theme=light');
  await expect(page.locator('.news-article').first()).toBeVisible();
  await page.setViewportSize({ width: 768, height: 1024 });
  await capture(page, 'real-market-light-768', 'Real Federal Reserve feed');
  await page.route('**/api/v1/news?*', (route) =>
    route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({
        error: {
          code: 'NEWS_UNAVAILABLE',
          message: 'News is temporarily unavailable. Please retry.',
          requestId: '00000000-0000-4000-8000-000000000001',
        },
      }),
    }),
  );
  await page.getByRole('button', { name: 'Check latest' }).click();
  await expect(page.getByRole('alert')).toContainText('temporarily unavailable');
  await capture(
    page,
    'api-outage-light-768',
    'Explicit browser fault injection; retained real headlines',
  );
  await page.unroute('**/api/v1/news?*');
  await page.getByRole('button', { name: 'Retry from the first page' }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
});
test('isolated fixture account gets canonical owned relevance after actual preview/confirmation; status and mobile states', async ({
  page,
  request,
}) => {
  test.skip(process.env['FOLIO_E2E_FIXTURE'] !== '1', 'Explicit fixture stack required');
  test.setTimeout(150000);
  const base = 'http://127.0.0.1:5190',
    session = await register(page, request, base);
  await page.getByRole('button', { name: 'Record transaction', exact: true }).click();
  await page.getByLabel('Canonical instrument').selectOption('AAPL:US');
  await page.getByLabel('Effective date and time · UTC').fill('2026-01-05T15:00');
  await page.getByLabel('Exchange trading date').fill('2026-01-05');
  await page.getByLabel('Quantity', { exact: true }).fill('2');
  await page.getByLabel(/^Native price ·/).fill('100');
  await page.getByLabel('Native fees / withholding', { exact: true }).fill('1');
  await page.getByRole('button', { name: 'Review transaction', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Review transaction', exact: true }),
  ).toBeFocused();
  await page.getByRole('button', { name: 'Confirm record', exact: true }).click();
  await expect(page).toHaveURL(/\/transactions$/);
  const before = await (
    await page.request.get(base + '/api/v1/portfolios/' + session.portfolioId + '/ledger', {
      headers: { Authorization: 'Bearer ' + session.token },
    })
  ).json();
  await page.goto(base + '/news?theme=dark');
  await expect(page.getByLabel('Synthetic news notice')).toBeVisible();
  await expect(page.locator('.news-article').first()).toContainText('Apple Inc.');
  await expect(page.locator('.news-article').first()).toContainText('AAPL:US');
  await capture(page, 'fixture-for-you-dark-1440', 'Isolated synthetic pipeline/owned relevance');
  await page.getByRole('button', { name: 'Portfolio', exact: true }).click();
  await expect(page.locator('.news-article')).toHaveCount(1);
  await page.locator('.news-article-title').click();
  await expect(page.getByRole('link', { name: /Read at source/ })).toBeVisible();
  await capture(page, 'fixture-portfolio-detail-dark-1440', 'Isolated synthetic owned relevance');
  await page.getByRole('button', { name: 'Market', exact: true }).click();
  await expect(page.locator('.news-article')).toHaveCount(5);
  let release: () => void = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/v1/news?*', async (route) => {
    await pending;
    await route.continue();
  });
  await page.getByRole('button', { name: 'Check latest' }).click();
  await expect(page.locator('.news-feed')).toHaveAttribute('aria-busy', 'true');
  await capture(page, 'fixture-pending-dark-1440', 'Explicit browser delayed-response test');
  release();
  await expect(page.locator('.news-feed')).toHaveAttribute('aria-busy', 'false');
  await page.unroute('**/api/v1/news?*');
  for (const status of ['stale', 'partial', 'unavailable'] as const) {
    await page.route('**/api/v1/news?*', async (route) => {
      const response = await route.fetch(),
        body = await response.json();
      body.sources[0].status = status;
      body.sources[0].reason = 'Explicit browser-only synthetic ' + status + ' state';
      await route.fulfill({ response, json: body });
    });
    await page.getByRole('button', { name: 'Check latest' }).click();
    await expect(page.getByText(/Some feeds have not refreshed completely/)).toBeVisible();
    await capture(
      page,
      'fixture-' + status + '-dark-1440',
      'Explicit isolated synthetic status injection',
    );
    await page.unroute('**/api/v1/news?*');
  }
  await page.goto(base + '/news?theme=light');
  await expect(page.locator('.news-article').first()).toBeVisible();
  await page.locator('.news-article-title').first().click();
  await expect(page.getByRole('link', { name: /Read at source/ })).toBeVisible();
  await capture(page, 'fixture-selected-light-1440', 'Isolated synthetic pipeline');
  await page.setViewportSize({ width: 390, height: 844 });
  await capture(page, 'fixture-selected-light-390', 'Isolated synthetic pipeline');
  await capture(
    page,
    'fixture-detail-focused-light-390',
    'Isolated synthetic owned relevance; focused detail in document flow',
    true,
  );
  await search(page, 'unmatched-unique-1234');
  await expect(page.getByText('No headlines match this search.')).toBeVisible();
  await capture(page, 'fixture-no-results-light-390', 'Isolated synthetic query');
  const after = await (
    await page.request.get(base + '/api/v1/portfolios/' + session.portfolioId + '/ledger', {
      headers: { Authorization: 'Bearer ' + session.token },
    })
  ).json();
  expect(after).toEqual(before);
});
