import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';
export async function selectAsset(page: Page, canonicalId: string) {
  const [symbol, exchange] = canonicalId.split(':');
  await page.getByRole('combobox', { name: 'Search assets', exact: true }).fill(canonicalId);
  const option = page.getByRole('option', {
    name: new RegExp(
      '^' + symbol!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' · .* · ' + exchange + ' · ',
    ),
  });
  await expect(option).toBeVisible();
  await option.click();
}
