// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AssetSearch } from './AssetSearch';
import type { Instrument } from '@folio/shared';
import { useState } from 'react';
const instrument: Instrument = {
  id: 'BTC:CRYPTO',
  symbol: 'BTC',
  name: 'Bitcoin',
  exchange: 'CRYPTO',
  currency: 'USD',
  assetClass: 'crypto',
  sector: 'Unknown',
  provider: 'coingecko',
  providerId: 'bitcoin',
  metadataSource: 'verified test identity',
};
function setup(rows: Instrument[] = [instrument]) {
  const fetcher = vi.fn<typeof fetch>().mockImplementation(
    async () =>
      new Response(
        JSON.stringify({
          instruments: rows,
          limit: 20,
          truncated: false,
          source: 'verified-catalogue',
          providers: [],
        }),
      ),
  );
  vi.stubGlobal('fetch', fetcher);
  const onSelect = vi.fn();
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}
    >
      <AssetSearch onSelect={onSelect} />
    </QueryClientProvider>,
  );
  return { fetcher, onSelect, input: screen.getByRole('combobox', { name: 'Search assets' }) };
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it('restores the selected asset on Escape while reporting unfinished edits to the parent', async () => {
  const editing = vi.fn();
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            instruments: [instrument],
            limit: 20,
            truncated: false,
            source: 'verified-catalogue',
            providers: [],
          }),
        ),
    ),
  );
  function Controlled() {
    const [selected, setSelected] = useState<Instrument>(instrument);
    return (
      <AssetSearch selectedInstrument={selected} onSelect={setSelected} onEditingChange={editing} />
    );
  }
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Controlled />
    </QueryClientProvider>,
  );
  const input = screen.getByRole('combobox', { name: 'Search assets' });
  expect((input as HTMLInputElement).value).toBe('BTC');
  fireEvent.change(input, { target: { value: 'another' } });
  expect(editing).toHaveBeenLastCalledWith(true);
  expect(fireEvent.keyDown(input, { key: 'Escape' })).toBe(false);
  expect((input as HTMLInputElement).value).toBe('BTC');
  expect(editing).toHaveBeenLastCalledWith(false);
});
it('starts empty without loading a catalogue/select or result-count prose, then searches while typing', async () => {
  const { fetcher, onSelect, input } = setup();
  expect(fetcher).not.toHaveBeenCalled();
  expect(screen.queryByText('Choose instrument')).toBeNull();
  fireEvent.change(input, { target: { value: 'bit' } });
  const option = await screen.findByRole('option', { name: /BTC.*Bitcoin/ });
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(String(fetcher.mock.calls[0]![0])).toContain('q=bit');
  fireEvent.click(option);
  expect(onSelect).toHaveBeenCalledWith(instrument);
  expect(input.getAttribute('aria-expanded')).toBe('false');
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  expect(onSelect).toHaveBeenCalledTimes(2);
});
it('supports keyboard selection/Escape and Search opens an exact asset name', async () => {
  const { input, onSelect } = setup();
  fireEvent.change(input, { target: { value: 'Bitcoin' } });
  await screen.findByRole('option');
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  expect(input.getAttribute('aria-activedescendant')).toBeTruthy();
  fireEvent.keyDown(input, { key: 'Escape' });
  expect(input.getAttribute('aria-expanded')).toBe('false');
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  expect(onSelect).toHaveBeenCalledWith(instrument);
});
it('keeps exchange collisions explicit instead of guessing the first result', async () => {
  const first = {
    ...instrument,
    id: 'INFY:NSE',
    symbol: 'INFY',
    name: 'Infosys',
    exchange: 'NSE' as const,
    currency: 'INR',
    assetClass: 'equity' as const,
    provider: 'yahoo' as const,
    providerId: 'INFY.NS',
  };
  const second = { ...first, id: 'INFY:BSE', exchange: 'BSE' as const, providerId: 'INFY.BO' };
  const { input, onSelect } = setup([first, second]);
  fireEvent.change(input, { target: { value: 'INFY' } });
  await screen.findAllByRole('option');
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  expect(onSelect).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onSelect).toHaveBeenCalledWith(first);
});
it('shows empty and safe malformed-response errors without allowing a raw-symbol bypass', async () => {
  const { input, onSelect, fetcher } = setup([]);
  fireEvent.change(input, { target: { value: 'unknown' } });
  await screen.findByText('No matching assets.');
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  expect(onSelect).not.toHaveBeenCalled();
  fetcher.mockImplementation(async () => new Response('{"instruments":[{"id":"injected"}]}'));
  fireEvent.change(input, { target: { value: 'another' } });
  await screen.findByText('Search unavailable. Try again.');
  await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(0));
  expect(onSelect).not.toHaveBeenCalled();
});
