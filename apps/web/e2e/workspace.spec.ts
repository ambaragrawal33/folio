import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { selectAsset } from './helpers/asset-selection';
test.skip(process.env['FOLIO_E2E_STACK'] !== '1', 'Real local stack required');
test('personal workspace from sign-up to planning, insights and settings', async ({
  page,
  request,
}) => {
  test.setTimeout(260000);
  page.setDefaultTimeout(35000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const email = 'workspace-' + Date.now() + '@example.test',
    password = 'Isolated local market browser verification passphrase!';
  await page.goto('/auth/register?theme=dark');
  await page.getByLabel('Name', { exact: true }).fill('Workspace Reviewer');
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

  try {
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const nav = async (name: string) => {
      await page
        .getByRole('navigation', { name: 'Primary', exact: true })
        .getByRole('link', { name, exact: true })
        .click();
    };
    const inspect = async (name: string) => {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: '.local/workspace-views/' + name + '.png', fullPage: true });
      expect
        .soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name)
        .toBe(0);
      const result = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      expect
        .soft(
          result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
          name,
        )
        .toEqual([]);
    };
    await button('Create portfolio').click();
    await button('Record transaction').click();
    await page.getByRole('heading', { name: 'Transaction details' }).waitFor();
    await selectAsset(page, 'TCS:NSE');
    await page
      .getByLabel('Date', { exact: true })
      .fill(new Date(Date.now() - 86400000).toISOString().slice(0, 10));
    await page.getByLabel('Units', { exact: true }).fill('1');
    await page.getByLabel('Price per unit · INR', { exact: true }).fill('100');
    await button('Review transaction').click();
    await button('Confirm record').click();
    await expect(page).toHaveURL(/transactions$/, { timeout: 20000 });
    await nav('Markets');
    await page.getByRole('heading', { name: 'Explore assets' }).waitFor();
    await page.getByRole('combobox', { name: 'Search assets', exact: true }).fill('tesla');
    await page.getByRole('option', { name: /^TSLA · Tesla.*US · USD/ }).click();
    await page.getByRole('link', { name: /View price & chart/ }).waitFor();
    await inspect('tesla');
    await nav('Markets');
    await button('QQQ').click();
    await page.getByRole('link', { name: /View price & chart/ }).waitFor();
    await selectAsset(page, 'TCS:NSE');
    await button('☆ Watch').click();
    await expect(button('★ Saved')).toBeVisible({ timeout: 15000 });
    await nav('Watchlist');
    await page.getByText('Saved assets · 1 / 50').waitFor();
    await page.reload();
    await page.getByText('Saved assets · 1 / 50').waitFor();
    await inspect('watchlist');
    await page.goto('/goals');
    await page.getByLabel('Goal name').fill('Education');
    await page.getByLabel('Target amount · INR').fill('100000');
    await page.getByLabel('Target date').fill('2031-01-01');
    await button('Create goal').click();
    await page.getByText('Education', { exact: true }).waitFor();
    await inspect('goals');
    await nav('Alerts');
    await page.getByRole('heading', { name: 'New price alert' }).waitFor();
    await selectAsset(page, 'TCS:NSE');
    await page.getByLabel('Target price · INR').fill('5000');
    await button('Create alert').click();
    await button('Check now').click();
    await page.getByText(/Check finished/).waitFor();
    await inspect('alerts');
    for (const name of ['Performance', 'Holdings', 'Dashboard', 'Transactions', 'Tax', 'News']) {
      await nav(name);
      await page.locator('main h1').first().waitFor();
      if (name === 'News') {
        await button('Latest').click();
        await page
          .getByRole('link', { name: /Open source/ })
          .first()
          .waitFor();
        await inspect('news-latest');
        for (const topic of ['Tech', 'Finance', 'Crypto', 'Business', 'Monetary policy']) {
          await button(topic).click();
          await page
            .getByRole('link', { name: /Open source/ })
            .first()
            .waitFor();
        }
      }
      if (name === 'Tax') await button('Tax profile').click();
      if (name === 'Dashboard') {
        await button('Refresh prices').click();
        await page.getByRole('slider', { name: 'Inspect portfolio value' }).waitFor();
      }
      if (name === 'Performance')
        await page.getByRole('group', { name: 'Portfolio chart range' }).waitFor();
      if (name === 'Holdings' || name === 'Transactions') {
        await page.locator('main table').first().waitFor();
        const done = page.waitForEvent('download');
        await button('Export CSV').click();
        const file = await done;
        expect(file.suggestedFilename()).toContain(name.toLowerCase());
        const content = await (
          await import('node:fs/promises')
        ).readFile(await file.path(), 'utf-8');
        expect(content).toContain('TCS:NSE');
      }
      await page.waitForTimeout(450);
      await inspect(name.toLowerCase());
    }
    await page.getByRole('link', { name: 'Settings', exact: true }).click();
    await page.getByRole('link', { name: 'Security', exact: true }).click();
    await page.getByText('This device', { exact: true }).waitFor();
    await page
      .getByRole('navigation', { name: 'Account sections' })
      .getByRole('link', { name: 'Notifications', exact: true })
      .click();
    await inspect('notification-settings');
    await button('Enable sound').click();
    await button('Test sound').click();
    await button('Mute').click();
    await page.getByRole('link', { name: 'Appearance', exact: true }).click();
    await page.getByLabel('Interface theme').selectOption('light');
    await button('Save changes').click();
    await page
      .getByText('Preferences saved.', { exact: false })
      .first()
      .waitFor({ timeout: 15000 });
    await inspect('settings');
    await page.setViewportSize({ width: 390, height: 844 });
    for (const name of ['Performance', 'News', 'Tax', 'Watchlist', 'Alerts']) {
      await button('Navigation').click();
      await page
        .getByRole('navigation', { name: 'Mobile primary' })
        .getByRole('link', { name, exact: true })
        .click();
      await page.locator('main h1').first().waitFor();
      await page.waitForTimeout(350);
      await inspect('mobile-' + name.toLowerCase());
    }
    expect(errors).toEqual([]);
  } finally {
    const erased = await page.request.delete('/api/v1/me', {
      headers: {
        Authorization: 'Bearer ' + token,
        Origin: 'http://127.0.0.1:5173',
        'X-Folio-CSRF': '1',
      },
      data: { password, confirmation: 'DELETE' },
    });
    expect(erased.ok()).toBe(true);
  }
});
