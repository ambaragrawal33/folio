// @vitest-environment jsdom
import { afterEach, beforeEach, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { PortfolioControls, NewPortfolio } from './PortfolioControls';
import { useAccess } from '../auth/client';
import { useActivePortfolio, useDisplayCurrency } from './client';
import { usePortfolioView } from './portfolio-view';
const first = {
  id: 'a'.repeat(24),
  name: 'My Portfolio',
  baseCurrency: 'INR',
  costBasis: 'FIFO',
  currencyLockedAt: null,
  revision: 0,
  managementVersion: 0,
};
const second = { ...first, id: 'b'.repeat(24), name: 'Research' };
let rows = [first, second],
  calls: { url: string; method: string; body: string; key: string }[] = [],
  failCreation = false;
const clients: QueryClient[] = [];
beforeEach(() => {
  localStorage.clear();
  usePortfolioView.setState({ users: {} });
  rows = [first, second];
  calls = [];
  failCreation = false;
  useAccess.setState({ status: 'authenticated', token: 'explicit-unit-test-token' });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url, options) => {
      if (options?.method === 'POST') {
        calls.push({
          url: String(url),
          method: options.method,
          body: String(options.body),
          key: (options.headers as Record<string, string>)['Idempotency-Key']!,
        });
        if (failCreation) {
          failCreation = false;
          return new Response(
            JSON.stringify({
              error: { code: 'UNAVAILABLE', message: 'Test outage', requestId: 'unit' },
            }),
            { status: 503 },
          );
        }
        const body = JSON.parse(String(options.body)),
          made = { ...first, id: 'c'.repeat(24), name: body.name };
        rows.push(made);
        return new Response(JSON.stringify(made));
      }
      return new Response(JSON.stringify({ portfolios: rows }));
    }),
  );
});
afterEach(() => {
  cleanup();
  for (const c of clients) c.clear();
  clients.length = 0;
  vi.unstubAllGlobals();
});
function Probe() {
  const p = useActivePortfolio(),
    currency = useDisplayCurrency(),
    location = useLocation();
  return (
    <p data-testid="view">
      {p?.id}|{currency}|{location.pathname}
    </p>
  );
}
function show(id = 'owner-a', demo = false) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  clients.push(client);
  client.setQueryData(['me'], {
    user: {
      id,
      demoReadonly: demo,
      name: 'Unit owner',
      preferences: { numberFormat: 'indian', theme: 'dark' },
      timezone: 'Asia/Kolkata',
    },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/dashboard']}>
        <PortfolioControls />
        <NewPortfolio />
        <Probe />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
it('switches owned portfolios and display currency with exact accessible labels, persists per user and ignores foreign stored IDs', async () => {
  const view = show();
  const portfolio = await screen.findByRole('combobox', { name: 'Portfolio' });
  await waitFor(() => expect((portfolio as HTMLSelectElement).value).toBe(first.id));
  fireEvent.change(portfolio, { target: { value: second.id } });
  fireEvent.change(screen.getByRole('combobox', { name: 'Display currency' }), {
    target: { value: 'USD' },
  });
  expect(screen.getByTestId('view').textContent).toContain(second.id + '|USD');
  view.unmount();
  usePortfolioView.setState({ users: {} });
  show();
  await waitFor(() => expect(screen.getByTestId('view').textContent).toContain(second.id + '|USD'));
  cleanup();
  show('owner-b');
  await waitFor(() => expect(screen.getByTestId('view').textContent).toContain(first.id + '|INR'));
  expect(calls).toHaveLength(0);
});
it('creates a named portfolio and repeats an uncertain response with the same idempotency key', async () => {
  failCreation = true;
  show();
  fireEvent.click(screen.getByRole('button', { name: 'New portfolio' }));
  const input = screen.getByLabelText('New portfolio name');
  expect(document.activeElement).toBe(input);
  fireEvent.change(input, { target: { value: '<script>' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create portfolio' }));
  expect(screen.getByRole('alert').textContent).toContain('Enter a name');
  expect(calls).toHaveLength(0);
  fireEvent.change(input, { target: { value: 'Long term' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create portfolio' }));
  const retry = await screen.findByRole('button', { name: 'Retry creation' });
  expect((input as HTMLInputElement).disabled).toBe(true);
  fireEvent.click(retry);
  await waitFor(() =>
    expect(screen.getByTestId('view').textContent).toContain('c'.repeat(24) + '|INR|/dashboard'),
  );
  expect(calls).toHaveLength(2);
  expect(calls[0]?.key).toBe(calls[1]?.key);
  expect(JSON.parse(calls[0]!.body)).toEqual({ name: 'Long term' });
});
it('keeps demo creation gated and disambiguates duplicate names by canonical portfolio ID', async () => {
  rows = [first, { ...second, name: first.name }];
  show('demo', true);
  await screen.findByRole('option', { name: 'My Portfolio · aaaaaa' });
  expect(screen.getByRole('option', { name: 'My Portfolio · bbbbbb' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'New portfolio' })).toBeNull();
  expect(screen.queryByRole('option', { name: '+ New portfolio' })).toBeNull();
});
