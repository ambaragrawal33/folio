import { selectAsset } from './helpers/asset-selection';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';

const evidence = '.local/ui-clarity/visual';
test.setTimeout(180000);

test('compact copy keeps disclosures, financial status and keyboard access in the read-only local demo', async ({
  page,
}) => {
  const audits: unknown[] = [],
    errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  async function route(path: string) {
    await page.evaluate((path) => {
      history.pushState({}, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);
  }
  async function capture(name: string) {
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
    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    audits.push({ name, geometry, axeViolations: axe.violations });
    await mkdir(evidence, { recursive: true });
    await writeFile(evidence + '/checks.json', JSON.stringify(audits, null, 2));
    expect(axe.violations).toEqual([]);
    await page.screenshot({ path: evidence + '/' + name + '.png', fullPage: true });
    await page.screenshot({ path: evidence + '/' + name + '-viewport.png' });
  }
  await page.goto('http://127.0.0.1:5180/auth/login?theme=dark');
  await page.getByRole('button', { name: 'Explore read-only demo', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Portfolio overview', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Read-only demo · synthetic data', { exact: true })).toBeVisible();
  await expect(page.locator('.portfolio-summary')).toBeVisible();
  await expect(page.locator('.portfolio-summary')).toContainText('Unrealized return');
  await expect(
    page.getByRole('button', { name: 'Record transaction', exact: true }),
  ).toBeDisabled();
  await expect(page.getByText('Positions and current exposure from your ledger.')).toHaveCount(0);
  await expect(page.getByText('Valuation details').locator('..')).not.toHaveAttribute('open');
  await expect(page.getByRole('img', { name: /Current allocation/ })).toBeVisible();
  await capture('01-dashboard-dark');
  await page.getByText('Valuation details', { exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(/Holdings value excludes cash/)).toBeVisible();
  await capture('02-valuation-details-dark');
  await page.keyboard.press('Enter');
  await expect(page.getByText(/Holdings value excludes cash/)).not.toBeVisible();
  const source = page.getByText('Source & price details', { exact: true });
  await source.focus();
  await page.keyboard.press('Enter');
  await expect(source.locator('..')).toHaveAttribute('open');
  await capture('03-price-details-dark');
  await page.keyboard.press('Enter');
  await route('/holdings');
  await expect(page.getByRole('heading', { name: 'Holdings', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /TCS/ })).toBeVisible();
  await capture('04-holdings-dark');
  await route('/markets');
  await expect(page.getByRole('combobox', { name: 'Search assets' })).toBeEnabled();
  await capture('05-search-dark');
  await page.getByRole('combobox', { name: 'Search assets' }).fill('INFY');
  await expect(page.getByRole('option')).toHaveCount(2);
  await capture('06-search-results-dark');
  await page.getByRole('combobox', { name: 'Search assets' }).fill('NO_SUCH_ASSET');
  await expect(page.getByText('No matching assets.', { exact: true })).toBeVisible();
  await capture('07-search-empty-dark');
  await route('/markets/ETH%3ACRYPTO');
  await expect(page.getByText('Stale', { exact: true })).toBeVisible();
  await expect(page.getByText(/Not a current quote/)).toBeVisible();
  await capture('08-stale-market-dark');
  await route('/markets/RELIANCE%3ABSE');
  await expect(page.getByText('Unavailable', { exact: true })).toBeVisible();
  await capture('09-unavailable-market-dark');
  await route('/settings');
  await page.getByRole('button', { name: 'Switch local display theme', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await route('/dashboard');
  await expect(page.getByRole('img', { name: /Current allocation/ })).toBeVisible();
  await capture('10-dashboard-light');
  await route('/holdings');
  await expect(page.getByRole('link', { name: /TCS/ })).toBeVisible();
  await capture('11-holdings-light');
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1024 });
    await route('/dashboard');
    await expect(page.getByRole('img', { name: /Current allocation/ })).toBeVisible();
    await capture('12-dashboard-light-' + width);
    await route('/holdings');
    await expect(page.getByRole('link', { name: /TCS/ })).toBeVisible();
    await capture('13-holdings-light-' + width);
  }
  const menu = page.getByRole('button', { name: 'Navigation', exact: true });
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  expect(await page.locator('.topbar').evaluate((el) => el.getBoundingClientRect().height)).toBe(
    56,
  );
  await capture('14-navigation-open-mobile');
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click();
  await page
    .getByRole('navigation', { name: 'Mobile primary' })
    .getByRole('link', { name: 'Dashboard', exact: true })
    .click();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await page.getByText('Valuation details', { exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(/Holdings value excludes cash/)).toBeVisible();
  await capture('15-details-mobile');
  expect(errors).toEqual([]);
});

test('synthetic chart remains readable with compact copy and keyboard disclosures', async ({
  page,
  request,
}) => {
  const origin = 'http://127.0.0.1:5190',
    email = 'ui-clarity-' + Date.now() + '@example.test',
    password = 'Isolated UI clarity verification passphrase!';
  let token = '';
  const audits: unknown[] = [];
  async function route(path: string) {
    await page.evaluate((path) => {
      history.pushState({}, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);
  }
  async function capture(name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => scrollTo(0, 0));
    const geometry = await page.evaluate(() => ({
      width: innerWidth,
      height: innerHeight,
      theme: document.documentElement.dataset['theme'],
      overflow: document.documentElement.scrollWidth > innerWidth,
      independent: [...document.querySelectorAll('main *, .workspace')]
        .filter(
          (el) =>
            ['auto', 'scroll'].includes(getComputedStyle(el).overflowY) &&
            el.scrollHeight > el.clientHeight,
        )
        .map((el) => el.className),
    }));
    expect(geometry.overflow).toBe(false);
    expect(geometry.independent).toEqual([]);
    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    audits.push({ name, geometry, axeViolations: axe.violations });
    await mkdir(evidence, { recursive: true });
    await writeFile(evidence + '/chart-checks.json', JSON.stringify(audits, null, 2));
    expect(axe.violations).toEqual([]);
    await page.screenshot({ path: evidence + '/' + name + '.png', fullPage: true });
    await page.screenshot({ path: evidence + '/' + name + '-viewport.png' });
  }
  try {
    await page.goto(origin + '/auth/register?theme=dark');
    await expect(
      page.getByText('Local test mode · synthetic prices & FX', { exact: true }),
    ).toBeVisible();
    await page.getByLabel('Name', { exact: true }).fill('UI Clarity Reviewer');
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
        const message = data.items.find((m: { To: { Mailbox: string; Domain: string }[] }) =>
          m.To.some((to) => to.Mailbox + '@' + to.Domain === email),
        );
        verification =
          (message?.Content.Body.replace(/=\r?\n/g, '').replace(/=3D/g, '=') ?? '').match(
            /http[^\s]+\/auth\/verify-email#token=[A-Za-z0-9_-]{43}/,
          )?.[0] ?? '';
        return Boolean(verification);
      })
      .toBe(true);
    const verify = new URL(verification);
    await page.goto(origin + verify.pathname + verify.hash);
    await page.getByRole('button', { name: 'Verify email', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Email verified');
    await page.goto(origin + '/auth/login?theme=dark');
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    const login = page.waitForResponse(
      (r) => r.url().endsWith('/auth/login') && r.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    token = (await (await login).json()).accessToken as string;
    await page.getByRole('button', { name: 'Create portfolio', exact: true }).click();
    await page.getByRole('button', { name: 'Record transaction', exact: true }).click();
    await selectAsset(page, 'TCS:NSE');
    await page.getByLabel('Date', { exact: true }).fill('2026-01-05');
    await page.getByLabel('Units', { exact: true }).fill('10');
    await page.getByLabel('Price per unit · INR', { exact: true }).fill('100');
    await page.getByRole('button', { name: 'Review transaction', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Review transaction', exact: true }),
    ).toBeFocused();
    await page.getByRole('button', { name: 'Confirm record', exact: true }).click();
    await expect(page).toHaveURL(/\/transactions$/);
    await route('/dashboard');
    await expect(page.getByRole('img', { name: /Synthetic local fixture prices/ })).toBeVisible();
    const slider = page.getByRole('slider');
    await slider.focus();
    await slider.press('Home');
    expect(await slider.inputValue()).toBe('0');
    await page.getByRole('button', { name: '1M', exact: true }).click();
    await expect(page.getByRole('button', { name: '1M', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await capture('16-chart-dashboard-dark');
    const source = page.getByText('Source & price details', { exact: true });
    await source.focus();
    await page.keyboard.press('Enter');
    await expect(source.locator('..')).toHaveAttribute('open');
    await capture('17-chart-source-details-dark');
    await page.keyboard.press('Enter');
    await route('/settings');
    await page.getByLabel('Interface theme').selectOption('light');
    await page.getByRole('button', { name: 'Save changes', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Preferences saved');
    await capture('18-settings-light');
    await route('/dashboard');
    await expect(page.getByRole('img', { name: /Synthetic local fixture prices/ })).toBeVisible();
    await capture('19-chart-dashboard-light');
    await page.setViewportSize({ width: 390, height: 844 });
    await capture('20-chart-dashboard-mobile');
    await route('/transactions/new');
    await selectAsset(page, 'TCS:NSE');
    await expect(page.getByLabel('Selected instrument')).toBeVisible();
    await capture('21-selected-instrument-mobile');
  } finally {
    if (token) {
      const erased = await page.request.delete(origin + '/api/v1/me', {
        headers: { Authorization: 'Bearer ' + token, Origin: origin, 'X-Folio-CSRF': '1' },
        data: { password, confirmation: 'DELETE' },
      });
      expect(erased.ok()).toBe(true);
    }
  }
});
