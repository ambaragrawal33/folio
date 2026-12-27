import { it, expect, vi } from 'vitest';
import { CachedProvider } from '../src/services/market-cache.ts';
import type { MarketCache } from '../src/services/market-cache.ts';
import { UpstoxDiscovery, parseEtfIdentities } from '../src/providers/upstox-discovery.ts';
import { UpstoxProvider } from '../src/providers/upstox.ts';
import { CoinbaseProvider, coinbaseIdentity } from '../src/providers/coinbase.ts';
import { LiveMarketGateway } from '../src/providers/adapters.ts';
import { ProviderTransport } from '../src/providers/transport.ts';
import { parseEnv } from '../src/config/env.ts';
import { instrumentMaster } from '../src/models/instrument-master.ts';
class Cache implements MarketCache {
  rows = new Map<string, string>();
  async get(k: string) {
    return this.rows.get(k) ?? null;
  }
  async set(k: string, v: string) {
    this.rows.set(k, v);
  }
  async acquire() {
    return true;
  }
  async release() {}
  async increment(k: string) {
    const n = Number(this.rows.get(k) ?? '0') + 1;
    this.rows.set(k, String(n));
    return n;
  }
}
const now = () => new Date('2026-10-26T10:00:00.000Z');
const env = parseEnv({
  NODE_ENV: 'test',
  MONGODB_URI: 'mongodb://localhost/folio',
  REDIS_URL: 'redis://localhost',
  WEB_ORIGIN: 'http://localhost:5173',
  COINBASE_LOCAL_MARKET_DATA: 'true',
  UPSTOX_ANALYTICS_TOKEN: 'SyntheticTokenOnlyForMetadataTests.NotARealToken.SyntheticSignature123',
});
const equity = {
  name: 'HDFC BANK LTD',
  trading_symbol: 'HDFCBANK',
  isin: 'INE040A01034',
  instrument_key: 'NSE_EQ|INE040A01034',
  exchange: 'NSE',
  segment: 'NSE_EQ',
  instrument_type: 'EQ',
};
const etf = {
  ...equity,
  name: 'Nippon India Silver ETF',
  trading_symbol: 'SILVERBEES',
  isin: 'INF204KC1402',
  instrument_key: 'NSE_EQ|INF204KC1402',
};
const csv =
  'Symbol,SecurityName,ISINNumber\r\nSILVERBEES,"Nippon, Silver ""ETF""",INF204KC1402\r\n';
it('uses official identity fields and ETF ISIN/symbol verification; excludes bonds and conflicting identities', async () => {
  const search = vi.fn(async () =>
    JSON.stringify({
      status: 'success',
      data: [
        equity,
        etf,
        { ...equity, trading_symbol: 'BOND', instrument_type: 'N1' },
        { ...equity, trading_symbol: 'BAD', instrument_key: 'BSE_EQ|INE040A01034' },
      ],
    }),
  );
  const registry = new UpstoxDiscovery(
    new CachedProvider(new Cache(), 'test', () => now().getTime()),
    search,
    async () => csv,
    now,
  );
  const rows = await registry.search('hdfc');
  expect(rows).toHaveLength(2);
  expect(rows.find((i) => i.symbol === 'SILVERBEES')).toMatchObject({
    assetClass: 'etf',
    currency: 'INR',
    provider: 'upstox',
    providerId: etf.instrument_key,
  });
  expect(rows.find((i) => i.symbol === 'HDFCBANK')).toMatchObject({
    assetClass: 'equity',
    sector: 'Unknown',
  });
  await registry.search('hdfc');
  expect(search).toHaveBeenCalledTimes(1);
  expect(await registry.search('')).toEqual([]);
  expect(await registry.search('x'.repeat(51))).toEqual([]);
});
it('parses quoted official CSV metadata and rejects malformed/oversized/unknown metadata', () => {
  expect(parseEtfIdentities(csv)).toEqual([{ symbol: 'SILVERBEES', isin: 'INF204KC1402' }]);
  for (const raw of [
    'wrong,headers\nA,B',
    'Symbol,ISINNumber\nA,bad',
    '"unfinished',
    'x'.repeat(262145),
  ])
    expect(() => parseEtfIdentities(raw)).toThrow();
});
it('fails closed on provider errors and omits ETFs when the verified ETF list is absent', async () => {
  const cached = new CachedProvider(new Cache(), 'absent', () => now().getTime());
  const registry = new UpstoxDiscovery(
    cached,
    async () => '{"status":"success","data":[' + JSON.stringify(etf) + ']}',
    async () => {
      throw new Error('outage');
    },
    now,
  );
  expect(await registry.search('silver')).toEqual([]);
  const bad = new UpstoxDiscovery(
    new CachedProvider(new Cache(), 'bad'),
    async () => '{"status":"error"}',
    async () => csv,
    now,
  );
  await expect(bad.search('hdfc')).rejects.toThrow('unavailable');
});
it('exposes exact Upstox volume/prices/ratios without changing quote shape or using floats', async () => {
  const fetcher = vi.fn<typeof fetch>(
    async (url) =>
      new Response(
        String(url).includes('key-ratios')
          ? '{"status":"success","data":[{"name":"P/E","company_value":"17.64"},{"name":"P/B","company_value":"7.68"}]}'
          : JSON.stringify({
              status: 'success',
              data: {
                row: {
                  instrument_token: 'NSE_EQ|INE467B01029',
                  symbol: 'TCS',
                  last_price: '100.123456789',
                  last_trade_time: String(now().getTime()),
                  prev_close_price: '99',
                  ohlc: { open: '98', high: '101', low: '97' },
                  volume: '12345678901234567890',
                  year_high: '120',
                  year_low: '80',
                  average_price: '100',
                  depth: { buy: [{ price: '100' }], sell: [{ price: '101' }] },
                },
              },
            }),
      ),
  );
  const provider = new UpstoxProvider(env, new Cache(), new ProviderTransport(fetcher), now),
    i = instrumentMaster.find((i) => i.id === 'TCS:NSE')!;
  const quotes = await provider.quotes([i]);
  expect(quotes[0]?.price).toBe('100.123456789');
  expect(quotes[0]).not.toHaveProperty('metrics');
  expect(await provider.metrics(i)).toMatchObject({
    volume: '12345678901234567890',
    pe: '17.64',
    pb: '7.68',
    high: '101',
    bid: '100',
    ask: '101',
    ratiosCheckedAt: now().toISOString(),
  });
});
const btc = instrumentMaster.find((i) => i.id === 'BTC:CRYPTO')!;
function coinbase() {
  const fetcher = vi.fn<typeof fetch>(async (url) => {
    const path = new URL(String(url)).pathname;
    return new Response(
      path === '/products'
        ? JSON.stringify([
            { id: 'BTC-USD', base_currency: 'BTC', quote_currency: 'USD', status: 'online' },
            { id: 'XYZ-USD', base_currency: 'XYZ', quote_currency: 'USD', status: 'online' },
            { id: 'EUR-USD', base_currency: 'EUR', quote_currency: 'USD', status: 'online' },
          ])
        : path === '/currencies'
          ? JSON.stringify([
              { id: 'BTC', name: 'Bitcoin', details: { type: 'crypto' } },
              { id: 'XYZ', name: 'Verified test token', details: { type: 'crypto' } },
              { id: 'EUR', name: 'Euro', details: { type: 'fiat' } },
            ])
          : path.endsWith('/ticker')
            ? JSON.stringify({
                price: '100.123456789',
                bid: '99',
                ask: '101',
                time: now().toISOString(),
              })
            : path.endsWith('/stats')
              ? JSON.stringify({ open: '90', high: '110', low: '80', volume: '123.456789' })
              : JSON.stringify([
                  [
                    String(Date.parse('2026-10-25T00:00:00Z') / 1000),
                    '80',
                    '110',
                    '90',
                    '100',
                    '123',
                  ],
                ]),
    );
  });
  return {
    provider: new CoinbaseProvider(env, new Cache(), new ProviderTransport(fetcher), now),
    fetcher,
  };
}
it('Coinbase uses public USD product/currency identities, preserves legacy BTC, and never accesses accounts/orders', async () => {
  const { provider, fetcher } = coinbase();
  expect(coinbaseIdentity(btc)).toBe('BTC-USD');
  expect((await provider.discover('Bitcoin'))[0]).toMatchObject({
    id: 'BTC:CRYPTO',
    provider: 'coinbase',
    currency: 'USD',
  });
  expect(await provider.discover('Euro')).toEqual([]);
  expect((await provider.discover('XYZ'))[0]?.providerId).toBe('XYZ-USD');
  expect((await provider.quotes([btc]))[0]).toMatchObject({
    price: '100.123456789',
    referencePrice: '90',
    referencePeriod: 'rolling-24h',
    fixture: false,
  });
  expect(await provider.metrics(btc)).toMatchObject({
    period: 'rolling-24h',
    volume: '123.456789',
    high: '110',
    pe: null,
  });
  expect((await provider.history(btc)).points).toEqual([{ date: '2026-10-25', price: '100' }]);
  for (const [url, init] of fetcher.mock.calls) {
    expect(String(url)).not.toMatch(/accounts|orders|wallets/);
    expect(init?.headers).not.toHaveProperty('Authorization');
  }
  expect(await provider.quotes([instrumentMaster.find((i) => i.id === 'AAPL:US')!])).toEqual([]);
});
it('Coinbase is local opt-in and fails closed on malformed market responses', async () => {
  expect(() =>
    parseEnv({
      NODE_ENV: 'test',
      MONGODB_URI: 'mongodb://remote/folio',
      REDIS_URL: 'redis://localhost',
      COINBASE_LOCAL_MARKET_DATA: 'true',
    }),
  ).toThrow();
  const disabled = new CoinbaseProvider(
    parseEnv({
      NODE_ENV: 'test',
      MONGODB_URI: 'mongodb://localhost/folio',
      REDIS_URL: 'redis://localhost',
      WEB_ORIGIN: 'http://localhost:5173',
    }),
    new Cache(),
  );
  expect(disabled.supports(btc)).toBe(false);
  expect(await disabled.quotes([btc])).toEqual([]);
  expect(await disabled.discover('Bitcoin')).toEqual([]);
  const p = new CoinbaseProvider(
    env,
    new Cache(),
    new ProviderTransport(
      vi.fn<typeof fetch>().mockResolvedValue(new Response('{"price":"invalid"}')),
    ),
    now,
  );
  expect(await p.quotes([btc])).toEqual([]);
  expect((await p.history(btc)).status).toBe('unavailable');
});

it('composed gateway keeps public crypto working when Indian search fails and preserves source-specific retention gates', async () => {
  const fetcher = vi.fn<typeof fetch>(async (address) => {
    const url = new URL(String(address));
    if (url.hostname === 'api.upstox.com') return new Response('{}', { status: 503 });
    if (url.pathname === '/products')
      return new Response(
        JSON.stringify([
          { id: 'BTC-USD', base_currency: 'BTC', quote_currency: 'USD', status: 'online' },
        ]),
      );
    if (url.pathname === '/currencies')
      return new Response(
        JSON.stringify([{ id: 'BTC', name: 'Bitcoin', details: { type: 'crypto' } }]),
      );
    if (url.pathname.endsWith('/ticker'))
      return new Response(
        JSON.stringify({ price: '100', time: now().toISOString(), bid: '99', ask: '101' }),
      );
    if (url.pathname.endsWith('/stats'))
      return new Response(JSON.stringify({ open: '90', high: '110', low: '80', volume: '20' }));
    return new Response(
      JSON.stringify([
        [String(Date.parse('2026-10-25T00:00:00Z') / 1000), '80', '110', '90', '100', '20'],
      ]),
    );
  });
  const gateway = new LiveMarketGateway(
    env,
    new Cache(),
    instrumentMaster,
    new ProviderTransport(fetcher),
    now,
  );
  const discovery = await gateway.discover('Bitcoin');
  expect(discovery.instruments[0]?.id).toBe('BTC:CRYPTO');
  expect(discovery.providers).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ provider: 'upstox', status: 'unavailable' }),
      expect.objectContaining({ provider: 'coinbase', status: 'available' }),
    ]),
  );
  expect(gateway.capability(btc)).toMatchObject({ display: true, quotes: false, closes: false });
  expect(gateway.canDisplayObservation(btc, 'Coinbase Exchange · local personal market data')).toBe(
    true,
  );
  expect(
    gateway.canDisplayObservation(
      instrumentMaster.find((i) => i.id === 'AAPL:US')!,
      'Coinbase Exchange',
    ),
  ).toBe(false);
  expect((await gateway.quotes([btc]))[0]?.source).toContain('Coinbase');
  expect((await gateway.history(btc)).points).toHaveLength(1);
  expect(await gateway.metrics(btc)).toMatchObject({ volume: '20' });
  await gateway.drain();
});
