// @vitest-environment jsdom
import { afterEach, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NewsScreen } from './NewsScreen';
import type * as AuthClient from '../auth/client';
const mocks = vi.hoisted(() => ({ api: vi.fn(), refetch: vi.fn(), portfolioError: false }));
vi.mock('../auth/client', async (original) => ({
  ...(await original<typeof AuthClient>()),
  api: mocks.api,
}));
vi.mock('../auth/session', () => ({
  useSession: () => ({ data: { user: { id: 'test-owner' } } }),
}));
vi.mock('../domain/client', () => ({
  usePortfolios: () => ({
    isPending: false,
    isError: mocks.portfolioError,
    data: { portfolios: [{ id: 'owned', revision: 1 }] },
    refetch: mocks.refetch,
  }),
  useFinancialDisplay: () => ({ date: (v: string) => v }),
}));
const article = {
  id: 'a'.repeat(64),
  headline: 'Explicit synthetic Apple Inc. news fixture',
  snippet: 'Synthetic test snippet.',
  url: 'https://example.invalid/news',
  sourceId: 'local-fixture',
  source: 'Synthetic fixture source',
  publishedAt: '2026-10-11T09:00:00.000Z',
  ingestedAt: '2026-10-11T10:00:00.000Z',
  instruments: ['AAPL:US'],
  relevantInstruments: ['AAPL:US'],
  relevance: 1,
  fixture: true,
};
const data = {
  items: [article],
  nextCursor: null,
  asOf: '2026-10-11T10:00:00.000Z',
  fixture: true,
  sources: [
    {
      id: 'local-fixture',
      name: 'Synthetic fixture source',
      enabled: true,
      status: 'fresh',
      reason: null,
      checkedAt: '2026-10-11T10:00:00.000Z',
      fetchedAt: '2026-10-11T10:00:00.000Z',
    },
  ],
  methodology: 'Explicit deterministic relevance test.',
};
function mount() {
  mocks.api.mockImplementation(async (path: string) =>
    path.startsWith('/news/' + article.id)
      ? { article, sources: data.sources, asOf: data.asOf }
      : data,
  );
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}
    >
      <NewsScreen />
    </QueryClientProvider>,
  );
}
afterEach(() => {
  cleanup();
  mocks.api.mockReset();
  mocks.refetch.mockReset();
  mocks.portfolioError = false;
});
it('labels fixtures, shows attributed headlines and retrieves one selected owned article with keyboard focus', async () => {
  mount();
  await screen.findByRole('button', { name: article.headline });
  expect(screen.getByLabelText('Synthetic news notice')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: article.headline }));
  await screen.findByText('Synthetic test snippet.');
  await waitFor(() =>
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Selected article' })),
  );
  expect(mocks.api.mock.calls.some((c) => String(c[0]).includes('portfolioId=owned'))).toBe(true);
  expect(screen.getByRole('link', { name: /Read at source/ }).getAttribute('rel')).toBe(
    'noopener noreferrer',
  );
});
it('changes views and searches only after explicit submission; no continuous polling', async () => {
  mount();
  await screen.findByRole('button', { name: article.headline });
  const before = mocks.api.mock.calls.length;
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Apple' } });
  expect(mocks.api.mock.calls.length).toBe(before);
  fireEvent.submit(screen.getByRole('searchbox').closest('form')!);
  await waitFor(() =>
    expect(mocks.api.mock.calls.some((c) => String(c[0]).includes('query=Apple'))).toBe(true),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Portfolio' }));
  await waitFor(() =>
    expect(mocks.api.mock.calls.some((c) => String(c[0]).includes('view=portfolio'))).toBe(true),
  );
  expect(screen.getByRole('button', { name: 'Portfolio' }).getAttribute('aria-pressed')).toBe(
    'true',
  );
});
it('renders truthful gated live-source/no-results states and source freshness disclosure', async () => {
  mount();
  await screen.findByRole('button', { name: article.headline });
  mocks.api.mockResolvedValue({
    ...data,
    items: [],
    fixture: false,
    sources: [
      {
        ...data.sources[0],
        id: 'yahoo',
        enabled: false,
        status: 'disabled',
        reason: 'Permission unverified',
      },
    ],
  });
  fireEvent.click(await screen.findByRole('button', { name: 'Check latest' }));
  await screen.findByText(/Live news sources are not enabled/);
  expect(screen.queryByLabelText('Synthetic news notice')).toBeNull();
  expect(screen.getByText('Permission unverified')).toBeTruthy();
});
it('keeps errors explicit and offers bounded user retry without pretending success', async () => {
  mount();
  await screen.findByRole('button', { name: article.headline });
  mocks.api.mockRejectedValue(new Error('Untrusted private stack'));
  fireEvent.click(screen.getByRole('button', { name: 'Check latest' }));
  await screen.findByRole('alert');
  expect(screen.queryByText('Untrusted private stack')).toBeNull();
  expect(screen.getByRole('button', { name: 'Retry from the first page' })).toBeTruthy();
});
it('supports bounded cursor navigation and clears selection when the page changes', async () => {
  mount();
  await screen.findByRole('button', { name: article.headline });
  mocks.api.mockResolvedValue({ ...data, nextCursor: 'signed-cursor' });
  fireEvent.click(await screen.findByRole('button', { name: 'Check latest' }));
  await waitFor(() =>
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(
      false,
    ),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  await waitFor(() =>
    expect(mocks.api.mock.calls.some((c) => String(c[0]).includes('cursor=signed-cursor'))).toBe(
      true,
    ),
  );
  expect(screen.getByText('Page 2')).toBeTruthy();
  await waitFor(() =>
    expect((screen.getByRole('button', { name: 'Previous' }) as HTMLButtonElement).disabled).toBe(
      false,
    ),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
  await screen.findByText('Page 1');
  await waitFor(() =>
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(
      false,
    ),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  await screen.findByText('Page 2');
  await waitFor(() =>
    expect(
      (screen.getByRole('button', { name: 'Check latest' }) as HTMLButtonElement).disabled,
    ).toBe(false),
  );
  const before = mocks.api.mock.calls.length;
  fireEvent.click(screen.getByRole('button', { name: 'Check latest' }));
  await screen.findByText('Page 1');
  await waitFor(() => expect(mocks.api.mock.calls.length).toBeGreaterThan(before));
  expect(String(mocks.api.mock.calls.at(-1)?.[0])).not.toContain('cursor=');
});
it('does not use incomplete portfolio context as another user scope', async () => {
  mocks.portfolioError = true;
  mount();
  expect(screen.getByRole('alert')).toBeTruthy();
  expect(screen.getByText('Portfolio context could not be loaded.')).toBeTruthy();
  expect(mocks.api).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Retry portfolio context' }));
  expect(mocks.refetch).toHaveBeenCalledTimes(1);
});
