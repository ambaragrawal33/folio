import { selectAsset } from './helpers/asset-selection';
import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
test.skip(
  process.env['FOLIO_E2E_UPSTOX'] !== '1',
  'Explicit local Upstox access required; no synthetic substitute',
);
test.setTimeout(360000);
const evidence = process.env['FOLIO_MARKET_EVIDENCE_DIR'] ?? '.local/upstox/visual',
  audits: unknown[] = [];
async function route(page: Page, path: string) {
  await page.evaluate((path) => {
    history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
}
async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => scrollTo(0, 0));
  const geometry = await page.evaluate(() => ({
    width: innerWidth,
    height: innerHeight,
    theme: document.documentElement.dataset['theme'],
    overflow: document.documentElement.scrollWidth > innerWidth,
    independent: [...document.querySelectorAll('main *, .workspace, .mobile-navigation')]
      .filter(
        (el) =>
          ['auto', 'scroll'].includes(getComputedStyle(el).overflowY) &&
          el.scrollHeight > el.clientHeight,
      )
      .map((el) => el.className),
  }));
  expect(geometry.overflow).toBe(false);
  expect(geometry.independent).toEqual([]);
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  audits.push({ name, geometry, axeViolations: axe.violations });
  await mkdir(evidence, { recursive: true });
  await writeFile(evidence + '/checks.json', JSON.stringify(audits, null, 2));
  expect(axe.violations).toEqual([]);
  await page.screenshot({ path: evidence + '/' + name + '.png', fullPage: true });
  await page.screenshot({ path: evidence + '/' + name + '-viewport.png' });
}
test('fresh owned normal account explores actual Upstox data, records reviewed BUY, reconciles screens and saves Light theme', async ({
  page,
  request,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const email = 'upstox-review-' + Date.now() + '@example.test',
    password = 'Isolated local market browser verification passphrase!';
  await page.goto('/auth/register?theme=dark');
  await page.getByLabel('Name', { exact: true }).fill('Local Market Reviewer');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('If this address');
  let verification = '';
  await expect
    .poll(async () => {
      const data = await (
        await request.get('http://127.0.0.1:8025/api/v2/messages?limit=100')
      ).json();
      const message = data.items.find(
        (m: { To: { Mailbox: string; Domain: string }[]; Content: { Body: string } }) =>
          m.To.some((to) => to.Mailbox + '@' + to.Domain === email),
      );
      const body = message?.Content.Body.replace(/=\r?\n/g, '').replace(/=3D/g, '=') ?? '';
      verification =
        body.match(/http[^\s]+\/auth\/verify-email#token=[A-Za-z0-9_-]{43}/)?.[0] ?? '';
      return Boolean(verification);
    })
    .toBe(true);
  const verify = new URL(verification);
  await page.goto(verify.pathname + verify.hash);
  await page.getByRole('button', { name: 'Verify email', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Email verified');
  await page.goto('/auth/login?theme=dark');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  const login = page.waitForResponse(
    (r) => r.url().endsWith('/auth/login') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  const token = (await (await login).json()).accessToken as string;
  // Browse before creating any portfolio: no hidden portfolio or economic mutation.
  await page.getByRole('link', { name: 'Explore asset prices', exact: true }).click();
  await page.getByRole('combobox', { name: 'Search assets', exact: true }).fill('TCS');
  await expect(page.getByRole('option', { name: /TCS · .* · NSE/ })).toBeVisible();
  const marketResponse = page.waitForResponse((r) =>
    r.url().includes('/instruments/TCS%3ANSE/market'),
  );
  await page.getByRole('option', { name: /TCS · .* · NSE/ }).click();
  const market = await (await marketResponse).json();
  expect(market.quote.fixture).toBe(false);
  expect(market.quote.source).toContain('Upstox');
  expect(market.history.fixture).toBe(false);
  expect(market.history.status).toBe('available');
  expect(market.history.points.length).toBeGreaterThan(20);
  expect(market.history.label).toContain('adjustment basis unverified');
  await expect(page.getByRole('img', { name: /Observed native closing prices/ })).toBeVisible();
  await capture(page, '01-live-asset-dark');
  const sourceDetails = page.getByText('Source & price details', { exact: true });
  await expect(sourceDetails.locator('..')).not.toHaveAttribute('open');
  await sourceDetails.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(market.history.label, { exact: true })).toBeVisible();
  await capture(page, '01-source-details-keyboard-dark');
  await page.keyboard.press('Enter');
  await expect(page.getByText(market.history.label, { exact: true })).not.toBeVisible();
  const slider = page.getByRole('slider');
  await slider.focus();
  await slider.press('Home');
  await expect(slider).toHaveAttribute('aria-valuetext', new RegExp(market.history.points[0].date));
  await page.getByRole('button', { name: '1M', exact: true }).click();
  await expect(page.getByRole('button', { name: '1M', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await route(page, '/dashboard');
  await page.getByRole('button', { name: 'Create portfolio', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Record transaction', exact: true })).toBeVisible();
  await capture(page, '02-empty-dashboard-dark');
  await page.getByRole('button', { name: 'Record transaction', exact: true }).click();
  await selectAsset(page, 'TCS:NSE');
  await page.getByLabel('Transaction type').selectOption('BUY');
  const effective = new Date(Date.now() - 60000).toISOString();
  await page.getByLabel('Date', { exact: true }).fill(effective.slice(0, 10));
  await page.getByLabel('Units', { exact: true }).fill('1');
  await page.getByLabel('Price per unit · INR', { exact: true }).fill(market.quote.price);
  await page.getByLabel('Fees / withholding', { exact: true }).fill('0');
  await page.getByRole('button', { name: 'Review transaction', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Review transaction', exact: true }),
  ).toBeFocused();
  await capture(page, '03-reviewed-buy-dark');
  await page.getByRole('button', { name: 'Confirm record', exact: true }).click();
  await expect(page).toHaveURL(/\/transactions$/);
  await route(page, '/dashboard');
  await expect(page.getByRole('img', { name: /Current allocation/ })).toBeVisible();
  await expect(page.getByRole('img', { name: /Observed native closing prices/ })).toBeVisible();
  await capture(page, '04-owned-dashboard-dark');
  const valuationDetails = page.getByText('Valuation details', { exact: true });
  await valuationDetails.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(/Holdings value excludes cash/)).toBeVisible();
  await capture(page, '04-valuation-details-keyboard-dark');
  await page.keyboard.press('Enter');
  await route(page, '/holdings');
  await expect(page.getByRole('link', { name: /TCS/ })).toBeVisible();
  await capture(page, '05-owned-holdings-dark');
  await page.getByRole('link', { name: /TCS/ }).click();
  await expect(page.getByRole('heading', { name: /Tata Consultancy/ })).toBeVisible();
  await capture(page, '06-owned-asset-dark');
  await route(page, '/settings');
  await page.getByLabel('Interface theme').selectOption('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Preferences saved');
  await capture(page, '07-settings-light');
  await route(page, '/dashboard');
  await expect(page.getByRole('img', { name: /Current allocation/ })).toBeVisible();
  await capture(page, '08-owned-dashboard-light');
  await route(page, '/holdings');
  await expect(page.getByRole('link', { name: /TCS/ })).toBeVisible();
  await capture(page, '09-holdings-light');
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1024 });
    await route(page, '/dashboard');
    await expect(page.getByRole('img', { name: /Current allocation/ })).toBeVisible();
    await capture(page, '10-dashboard-light-' + width);
    await route(page, '/markets/TCS%3ANSE');
    await expect(page.getByRole('slider')).toBeVisible();
    await capture(page, '11-live-asset-light-' + width);
    if (width === 390) {
      const menu = page.getByRole('button', { name: 'Navigation', exact: true });
      await menu.click();
      await expect(menu).toHaveAttribute('aria-expanded', 'true');
      expect(
        await page.locator('.topbar').evaluate((el) => el.getBoundingClientRect().height),
      ).toBe(56);
      await capture(page, '12-mobile-menu-open');
      await page.keyboard.press('Escape');
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
      await menu.click();
      await page
        .getByRole('navigation', { name: 'Mobile primary' })
        .getByRole('link', { name: 'Holdings', exact: true })
        .click();
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
      await capture(page, '13-mobile-holdings-light');
    }
  }
  const p = await (
    await page.request.get('/api/v1/portfolios', { headers: { Authorization: 'Bearer ' + token } })
  ).json();
  const valuation = await (
    await page.request.get('/api/v1/portfolios/' + p.portfolios[0].id + '/valuation', {
      headers: { Authorization: 'Bearer ' + token },
    })
  ).json();
  expect(valuation.holdings[0].quote.source).toContain('Upstox');
  expect(valuation.holdings[0].quote.fixture).toBe(false);
  expect(valuation.holdings[0].quantity).toBe('1');
  await route(page, '/markets/AAPL%3AUS');
  await page.getByText('Source & price details', { exact: true }).click();
  await expect(
    page.getByText(
      'No permitted market quote is available. Provider access or coverage may be unavailable.',
    ),
  ).toBeVisible();
  await capture(page, '14-unsupported-market-mobile');
  await route(page, '/markets/TCS%3ABSE');
  await expect(page.getByText('Stale', { exact: true })).toBeVisible();
  await capture(page, '15-bse-conservative-stale-mobile');
  await page.route('**/api/v1/instruments/TCS%3ANSE/market', (r) => r.abort('connectionrefused'));
  await route(page, '/markets/TCS%3ANSE');
  await page.getByRole('button', { name: 'Check price', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Market data could not be loaded');
  await capture(page, '16-network-failure-mobile');
  await page.unrouteAll({ behavior: 'wait' });
  await page.getByRole('button', { name: 'Check price', exact: true }).click();
  await expect(page.getByRole('slider')).toBeVisible();
  await capture(page, '17-recovered-market-mobile');
  expect(errors).toEqual([]);
  // Remove only this newly created verification account through the existing privacy API.
  const erased = await page.request.delete('/api/v1/me', {
    headers: {
      Authorization: 'Bearer ' + token,
      Origin: 'http://127.0.0.1:5173',
      'X-Folio-CSRF': '1',
    },
    data: { password, confirmation: 'DELETE' },
  });
  expect(erased.ok()).toBe(true);
});
