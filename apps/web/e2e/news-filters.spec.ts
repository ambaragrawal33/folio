import { test, expect } from '@playwright/test';
import type { Page, APIRequestContext } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
test.skip(process.env['FOLIO_E2E_STACK'] !== '1', 'Real local stack required');
const evidence = process.env['FOLIO_NEWS_FILTER_EVIDENCE_DIR'] ?? '.local/news-filters/visual';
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
async function capture(
  page: Page,
  name: string,
  mode: string,
  detailFocus: boolean | 'economic' = false,
) {
  await mkdir(evidence, { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  if (detailFocus === 'economic') await page.locator('.news-economic').scrollIntoViewIfNeeded();
  else if (detailFocus) await page.locator('.news-detail').scrollIntoViewIfNeeded();
  else await page.evaluate(() => window.scrollTo(0, 0));
  const geometry = await page.evaluate(() => ({
    viewport: innerWidth,
    scrollY,
    height: innerHeight,
    document: document.documentElement.scrollWidth,
    clippedReleaseControls: [...document.querySelectorAll('.news-release-control')]
      .filter(
        (e) =>
          e.clientWidth > 0 && (e.scrollWidth > e.clientWidth || e.scrollHeight > e.clientHeight),
      )
      .map((e) => e.textContent),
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
  expect(geometry.clippedReleaseControls).toEqual([]);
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
test('real national releases, combined filters, exact figures, keyboard and responsive News workflow', async ({
  page,
  request,
}) => {
  test.skip(process.env['FOLIO_E2E_NEWS_LIVE'] !== '1', 'Opt-in actual official feed verification');
  test.setTimeout(240000);
  const base = 'http://127.0.0.1:5173';
  const session = await register(page, request, base);
  await page.goto(base + '/news?theme=dark');
  await expect(page.locator('.news-article').first()).toBeVisible();
  await page.getByText(/Country and topic filters/).click();
  await capture(
    page,
    'filters-open-dark-1440',
    'Actual normal account, country/topic controls derived',
  );
  await page.getByRole('checkbox', { name: 'United States' }).focus();
  await expect(page.getByRole('checkbox', { name: 'United States' })).toBeFocused();
  await page.keyboard.press('Space');
  await page.getByRole('checkbox', { name: 'Employment / jobs' }).check();
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.locator('.news-feed')).toHaveAttribute('aria-busy', 'false');
  await expect(page.locator('.news-article').first()).toContainText('BLS employment');
  await search(page, 'Employment');
  await capture(page, 'employment-us-dark-1440', 'Real official BLS employment announcement feed');
  await page.locator('.news-article-title').first().click();
  await expect(page.getByRole('heading', { name: 'Selected article' })).toBeFocused();
  await expect(page.locator('.news-metadata')).toContainText('national BLS program');
  await capture(
    page,
    'employment-source-dark-1440',
    'Real US national-program classification provenance',
  );
  await search(page, '');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('.news-feed')).toHaveAttribute('aria-busy', 'false');
  await page.getByRole('checkbox', { name: 'China' }).check();
  await page.getByRole('checkbox', { name: 'Crypto', exact: true }).check();
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.getByText(/this does not mean no news exists/)).toBeVisible();
  await capture(
    page,
    'unsupported-coverage-dark-1440',
    'Actual no permitted country/topic match, not a claim of zero global news',
  );
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('.news-feed')).toHaveAttribute('aria-busy', 'false');
  await page.getByRole('button', { name: 'Show economic release data' }).click();
  await expect(page.locator('.news-economic-grid .news-article')).toHaveCount(4);
  const response = await page.request.get(base + '/api/v1/news/economic-releases', {
    headers: { Authorization: 'Bearer ' + session.token },
  });
  expect(response.status()).toBe(200);
  expect(response.headers()['cache-control']).toBe('no-store');
  const data = await response.json();
  expect(data.fixture).toBe(false);
  expect(data.items.map((r: { metric: string }) => r.metric)).toEqual([
    'cpi-monthly',
    'cpi-yearly',
    'payroll-change',
    'unemployment-rate',
  ]);
  expect(
    data.items.every(
      (r: { value: unknown; source: string; country: string; fixture: boolean }) =>
        typeof r.value === 'string' &&
        r.source === 'U.S. Bureau of Labor Statistics' &&
        r.country === 'US' &&
        !r.fixture,
    ),
  ).toBe(true);
  await capture(
    page,
    'economic-data-dark-1440',
    'Actual verified four BLS numerical values; reference periods/units not inferred from headlines',
  );
  await page
    .locator('.news-economic-grid .news-article')
    .first()
    .getByText('Source and timing')
    .click();
  await expect(page.locator('.news-economic')).toContainText('CUSR0000SA0');
  await capture(
    page,
    'economic-provenance-dark-1440',
    'Actual series, adjustment, period, source-feed update and observation time',
  );
  await page.getByRole('checkbox', { name: 'United States' }).check();
  await page.getByRole('checkbox', { name: 'Inflation / prices' }).check();
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.locator('.news-economic-grid .news-article')).toHaveCount(2);
  await expect(page.locator('.news-feed')).toHaveAttribute('aria-busy', 'false');
  await capture(
    page,
    'inflation-us-dark-1440',
    'Real inflation announcement filters and two independent CPI measures',
  );
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('.news-feed')).toHaveAttribute('aria-busy', 'false');
  await page.goto(base + '/news?theme=light');
  await expect(page.locator('.news-feed')).toHaveAttribute('aria-busy', 'false');
  await page.getByText(/Country and topic filters/).click();
  await page.getByRole('button', { name: 'Show economic release data' }).click();
  await expect(page.locator('.news-economic-grid .news-article')).toHaveCount(4);
  await capture(page, 'filters-economic-light-1440', 'Real data, derived Light composition');
  await page.setViewportSize({ width: 390, height: 844 });
  await capture(page, 'filters-light-390', 'Derived mobile controls; normal document flow');
  await capture(
    page,
    'economic-light-390',
    'Derived mobile economic values; full-page continuation preserves all rows',
    'economic',
  );
  const nav = page.getByRole('button', { name: 'Navigation' });
  await nav.focus();
  await page.keyboard.press('Enter');
  await expect(nav).toHaveAttribute('aria-expanded', 'true');
  expect((await page.locator('.topbar').boundingBox())!.height).toBe(56);
  await expect(page.locator('.portfolio-context')).toBeHidden();
  await capture(page, 'navigation-open-light-390', 'Unchanged approved inline mobile navigation');
  await page.keyboard.press('Escape');
  await expect(nav).toHaveAttribute('aria-expanded', 'false');
  await nav.click();
  await page.locator('#mobile-nav').getByRole('link', { name: 'Holdings', exact: true }).click();
  await expect(nav).toHaveAttribute('aria-expanded', 'false');
  await page.goto(base + '/news?theme=light');
  await page.getByRole('button', { name: 'Show economic release data' }).click();
  await expect(page.locator('.news-economic-grid .news-article')).toHaveCount(4);
  await page.setViewportSize({ width: 768, height: 1024 });
  await capture(page, 'economic-light-768', 'Derived tablet numerical panel');
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  let handled!: () => void;
  const routed = new Promise<void>((resolve) => {
    handled = resolve;
  });
  await page.route('**/api/v1/news/economic-releases?*', async (route) => {
    await pending;
    await route.continue();
    handled();
  });
  await page.getByRole('button', { name: 'Check release data' }).click();
  await expect(page.getByText('Checking release data…')).toBeVisible();
  await capture(
    page,
    'economic-pending-light-768',
    'Controlled browser delay, not an upstream latency claim',
  );
  release();
  await routed;
  await page.unroute('**/api/v1/news/economic-releases?*');
  await expect(page.locator('.news-economic')).toHaveAttribute('aria-busy', 'false');
  await page.route('**/api/v1/news/economic-releases?*', (route) => route.abort('failed'));
  await page.getByRole('button', { name: 'Check release data' }).click();
  await expect(page.getByRole('alert')).toContainText('No values have been invented');
  await capture(
    page,
    'economic-retry-light-768',
    'Controlled browser outage, retained prior values and explicit retry',
  );
  await page.unroute('**/api/v1/news/economic-releases?*');
  await page.getByRole('button', { name: 'Retry release data' }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.route('**/api/v1/news/economic-releases?*', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ...data,
        sources: data.sources.map((s: Record<string, unknown>) => ({ ...s, status: 'stale' })),
      }),
    }),
  );
  await page.getByRole('button', { name: 'Check release data' }).click();
  await expect(page.getByText(/Last validated observations are retained/)).toBeVisible();
  await capture(
    page,
    'economic-stale-light-768',
    'Controlled stale source metadata; actual retained values and dates are unchanged',
  );
  await page.unroute('**/api/v1/news/economic-releases?*');
  await page.route('**/api/v1/news/economic-releases?*', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ...data,
        sources: data.sources.map((s: Record<string, unknown>, i: number) => ({
          ...s,
          status: i === 0 ? 'unavailable' : 'fresh',
        })),
      }),
    }),
  );
  await page.getByRole('button', { name: 'Check release data' }).click();
  await expect(page.getByText(/Source check: unavailable/).first()).toBeVisible();
  await capture(
    page,
    'economic-source-unavailable-light-768',
    'Controlled source failure with peer feeds fresh; prior valid numerical observations retained',
  );
  await page.unroute('**/api/v1/news/economic-releases?*');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByText(/Country and topic filters/).click();
  await page.getByRole('checkbox', { name: 'India' }).check();
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.getByText(/Other-country coverage is not enabled/)).toBeVisible();
  await capture(page, 'no-country-coverage-light-390', 'No invented India numerical coverage');
});
test('isolated synthetic economic fixtures remain labelled and absent from normal account responses', async ({
  page,
  request,
}) => {
  test.setTimeout(120000);
  const base = 'http://127.0.0.1:5190';
  const session = await register(page, request, base);
  await page.goto(base + '/news?theme=dark');
  await page.getByRole('button', { name: 'Show economic release data' }).click();
  await expect(page.getByText(/not official BLS observations/)).toBeVisible();
  await expect(page.locator('.news-economic-grid .news-article')).toHaveCount(4);
  await capture(
    page,
    'synthetic-economic-dark-1440',
    'Explicit existing isolated writable fixture mode, not real BLS values',
  );
  const data = await (
    await page.request.get(base + '/api/v1/news/economic-releases', {
      headers: { Authorization: 'Bearer ' + session.token },
    })
  ).json();
  expect(data.fixture).toBe(true);
  expect(
    data.items.every(
      (r: { fixture: boolean; source: string }) => r.fixture && r.source.includes('synthetic'),
    ),
  ).toBe(true);
});
