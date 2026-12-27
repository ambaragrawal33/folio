// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { formatMoney } from '@folio/shared';
const mocks = vi.hoisted(() => ({ api: vi.fn() }));
vi.mock('../auth/client', () => ({ api: mocks.api, ApiError: class extends Error {} }));
vi.mock('../auth/session', () => ({
  useSession: () => ({ data: { user: { demoReadonly: false } } }),
}));
vi.mock('./client', () => ({
  useFinancialDisplay: () => ({
    money: (v: string | null) => formatMoney(v, 'INR', 'indian'),
    quantity: (v: string) => v,
    date: (v: string) => v,
  }),
}));
import { TaxScreen } from './TaxScreen';
const data = {
  year: 2026,
  checkedAt: '2026-10-27T08:00:00.000Z',
  rulesVersion: 'IN-2026-27',
  profile: { version: 0, profile: null },
  portfolioCount: 1,
  complete: false,
  reasons: ['Set up your tax profile.'],
  realized: [],
  lots: [],
  realizedTotals: null,
  sellTodayTotals: null,
  incrementalSellTax: null,
  instruments: [
    { id: 'BTC:CRYPTO', symbol: 'BTC', exchange: 'CRYPTO', currency: 'USD', assetClass: 'crypto' },
  ],
  inputs: [],
};
function show() {
  mocks.api.mockResolvedValue(data);
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}
    >
      <TaxScreen />
    </QueryClientProvider>,
  );
}
afterEach(() => {
  cleanup();
  mocks.api.mockReset();
});
it('shows an honest incomplete summary and working view navigation without invented tax', async () => {
  show();
  await screen.findByText('Set up your tax estimate');
  expect(screen.getByRole('button', { name: 'Overview' }).getAttribute('aria-pressed')).toBe(
    'true',
  );
  fireEvent.click(screen.getByRole('button', { name: 'If sold today' }));
  expect(screen.getByText(/No open lots/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Rules & charges' }));
  expect(screen.getByText('New regime slabs')).toBeTruthy();
  expect(screen.getByText(/No VDA loss set-off/)).toBeTruthy();
});
it('keeps classification editing open and requires a complete explicit profile declaration', async () => {
  show();
  await screen.findByText('Set up your tax estimate');
  fireEvent.click(screen.getByRole('button', { name: 'Tax profile' }));
  fireEvent.click(screen.getByText(/Asset tax classifications/));
  const select = screen.getByLabelText('Tax classification · BTC:CRYPTO') as HTMLSelectElement,
    details = select.closest('details')!;
  expect(details.open).toBe(true);
  fireEvent.change(select, { target: { value: 'vda' } });
  expect(details.open).toBe(true);
  expect(screen.getByLabelText('Classification source · BTC:CRYPTO')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Save tax profile' }));
  expect(screen.getByRole('alert').textContent).toContain('Confirm');
  fireEvent.change(screen.getByLabelText('Other ordinary income · INR'), {
    target: { value: '1400000' },
  });
  fireEvent.change(screen.getByLabelText('Classification source · BTC:CRYPTO'), {
    target: { value: 'User verified classification' },
  });
  fireEvent.click(screen.getByRole('checkbox', { name: /resident Indian individual/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Save tax profile' }));
  await waitFor(() =>
    expect(
      mocks.api.mock.calls.some(
        ([path, , body, method]) =>
          path === '/tax/profile' &&
          body.profile.otherIncome === '1400000' &&
          body.profile.classifications[0].category === 'vda' &&
          method === 'PUT',
      ),
    ).toBe(true),
  );
});
it('offers explicit retry for failure instead of reporting a successful empty calculation', async () => {
  show();
  mocks.api.mockRejectedValue(new Error('Internal provider secret must not appear'));
  fireEvent.click(await screen.findByRole('button', { name: 'Refresh estimate' }));
  await screen.findByText('Tax estimates could not be loaded.');
  expect(screen.queryByText(/Internal provider secret/)).toBeNull();
  expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
});
