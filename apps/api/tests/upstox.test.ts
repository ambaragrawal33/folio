import { describe, it, expect, vi } from 'vitest';
import { parseEnv } from '../src/config/env.ts';
import { UpstoxProvider } from '../src/providers/upstox.ts';
import { LiveMarketGateway } from '../src/providers/adapters.ts';
import { ProviderTransport } from '../src/providers/transport.ts';
import type { MarketCache } from '../src/services/market-cache.ts';
import { instrumentMaster, marketInstrumentMaster } from '../src/models/instrument-master.ts';
const config = {
  NODE_ENV: 'test',
  MONGODB_URI: 'mongodb://localhost/folio',
  REDIS_URL: 'redis://localhost',
  WEB_ORIGIN: 'http://localhost:5173',
  UPSTOX_ANALYTICS_TOKEN:
    'SyntheticTokenForUnitTestsOnly.NotAnActualAccessToken.SyntheticSignature0123456789',
};
const time = new Date('2026-10-23T08:30:00.000Z');
const instrument = instrumentMaster.find((i) => i.id === 'TCS:NSE')!;
const other = instrumentMaster.find((i) => i.id === 'INFY:NSE')!;
class Cache implements MarketCache {
  rows = new Map<string, string>();
  async get(key: string) {
    return this.rows.get(key) ?? null;
  }
  async set(key: string, value: string) {
    this.rows.set(key, value);
  }
  async acquire() {
    return true;
  }
  async release() {}
  async increment(key: string) {
    const value = Number(this.rows.get(key) ?? '0') + 1;
    this.rows.set(key, String(value));
    return value;
  }
}
const quote = (
  key = 'NSE_EQ|INE467B01029',
  symbol = 'TCS',
  price = '3000.1234567890',
  stamp = String(time.getTime()),
) =>
  `{"instrument_token":"${key}","symbol":"${symbol}","last_price":${price},"prev_close_price":2900,"last_trade_time":${stamp}}`;
const body = (row = quote()) => `{"status":"success","data":{"row":${row}}}`;
function setup(raw = body(), cache = new Cache()) {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(raw));
  const provider = new UpstoxProvider(
    parseEnv(config),
    cache,
    new ProviderTransport(fetcher),
    () => time,
  );
  return { fetcher, provider, cache };
}
describe('Upstox read-only local adapter', () => {
  it('retains a prior valid quote as stale on a missing or malformed update without manufacturing a new as-of', async () => {
    const { provider, fetcher, cache } = setup();
    const original = (await provider.quotes([instrument]))[0]!;
    const key = [...cache.rows.keys()].find((k) => k.includes(':market:upstox:quote:'))!;
    const saved = JSON.parse(cache.rows.get(key)!);
    saved.fetchedAt = time.getTime() - 40000;
    cache.rows.set(key, JSON.stringify(saved));
    fetcher.mockResolvedValue(new Response('{"status":"success","data":{}}'));
    const stale = (await provider.quotes([instrument]))[0]!;
    expect(stale).toMatchObject({ price: original.price, asOf: original.asOf, status: 'stale' });
    await provider.drain();
    expect(JSON.stringify([...cache.rows])).not.toContain(config.UPSTOX_ANALYTICS_TOKEN);
  });
  it('resolves exact canonical aliases without changing stored instruments and batches requests', async () => {
    const { provider, fetcher } = setup(
      `{"status":"success","data":{"a":${quote()},"b":${quote('NSE_EQ|INE009A01021', 'INFY')}}}`,
    );
    const values = await provider.quotes([instrument, other, instrument]);
    expect(values).toHaveLength(2);
    expect(values[0]).toMatchObject({
      price: '3000.123456789',
      referencePrice: '2900',
      fixture: false,
      status: 'fresh',
      asOf: time.toISOString(),
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(String(fetcher.mock.calls[0]![0])).not.toContain(config.UPSTOX_ANALYTICS_TOKEN);
    expect(JSON.stringify(values)).not.toContain(config.UPSTOX_ANALYTICS_TOKEN);
    expect((fetcher.mock.calls[0]![1]?.headers as Record<string, string>).Authorization).toBe(
      'Bearer ' + config.UPSTOX_ANALYTICS_TOKEN,
    );
    expect(await provider.quotes([instrument])).toHaveLength(1);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(provider.supports({ ...instrument, currency: 'USD' })).toBe(false);
    expect(provider.supports({ ...instrument, providerId: 'OTHER.NS' })).toBe(false);
    expect(await provider.quotes([instrumentMaster.find((i) => i.id === 'AAPL:US')!])).toEqual([]);
    await provider.drain();
  });
  it.each([
    ['zero', quote(undefined, undefined, '0'), '0'],
    ['negative', quote(undefined, undefined, '-1'), null],
    ['wrong identity', quote('NSE_EQ|INE009A01021'), null],
    ['wrong symbol', quote(undefined, 'OTHER'), null],
    ['future', quote(undefined, undefined, '5', String(time.getTime() + 10000)), null],
    ['invalid time', quote(undefined, undefined, '5', '0'), null],
    ['old time', quote(undefined, undefined, '5', String(time.getTime() - 86400000)), '5'],
  ])('handles %s safely', async (_name, raw, expected) => {
    const { provider } = setup(body(raw));
    const values = await provider.quotes([instrument]);
    expect(values[0]?.price ?? null).toBe(expected);
    if (_name === 'old time') expect(values[0]?.status).toBe('stale');
  });
  it('preserves partial/missing responses and rejects duplicates, malformed data, denial and rate limits', async () => {
    expect(await setup().provider.quotes([instrument, other])).toHaveLength(1);
    for (const raw of [
      'invalid',
      '{"status":"error"}',
      '{"status":"success","data":{}}',
      '{"status":"success","data":{"a":{}}}',
      `{"status":"success","data":{"a":${quote()},"b":${quote()}}}`,
    ])
      expect(await setup(raw).provider.quotes([instrument])).toEqual([]);
    const { provider, fetcher, cache } = setup();
    fetcher.mockResolvedValue(new Response('redacted', { status: 401 }));
    expect(await provider.quotes([instrument])).toEqual([]);
    fetcher.mockResolvedValue(new Response('redacted', { status: 429 }));
    expect(await provider.quotes([instrument])).toEqual([]);
    const budgetKey = 'folio:normal:upstox:budget:' + Math.floor(time.getTime() / 60000);
    cache.rows.set(budgetKey, '20');
    expect(await provider.quotes([instrument])).toEqual([]);
    await expect(provider.quotes(Array.from({ length: 26 }, () => instrument))).rejects.toThrow(
      'unavailable',
    );
  });
  it('does not request an unconfigured provider or enable fixture/demo/remote access', async () => {
    const { UPSTOX_ANALYTICS_TOKEN: _token, ...off } = config;
    void _token;
    const fetcher = vi.fn<typeof fetch>();
    const provider = new UpstoxProvider(parseEnv(off), new Cache(), new ProviderTransport(fetcher));
    expect(await provider.quotes([instrument])).toEqual([]);
    expect((await provider.history(instrument)).status).toBe('unavailable');
    expect(fetcher).not.toHaveBeenCalled();
    for (const extra of [
      { DEMO_MODE: 'true' },
      { LOCAL_FIXTURE_MODE: 'true' },
      { WEB_ORIGIN: 'https://example.com' },
      { MONGODB_URI: 'mongodb://example.com/folio' },
      { REDIS_URL: 'redis://example.com' },
      { NODE_ENV: 'production' },
    ])
      expect(() => parseEnv({ ...config, ...extra })).toThrow();
  });
  it('returns ascending exact daily closes; distinguishes unknown adjustments from portfolio performance', async () => {
    const raw =
      '{"status":"success","data":{"candles":[["2026-10-22T00:00:00+05:30",1,4,1,3.123456789,1,0],["2026-10-21T00:00:00+05:30",1,4,1,2,1,0]]}}';
    const { provider, fetcher } = setup(raw);
    const h = await provider.history(instrument);
    expect(h.status).toBe('available');
    expect(h.fixture).toBe(false);
    expect(h.label).toContain('adjustment basis unverified');
    expect(h.points).toEqual([
      { date: '2026-10-21', price: '2' },
      { date: '2026-10-22', price: '3.123456789' },
    ]);
    await provider.history(instrument);
    expect(fetcher).toHaveBeenCalledTimes(1);
    for (const candle of [
      '[]',
      '[["invalid",1,2,1,2,1]]',
      '[["2027-01-01T00:00:00+05:30",1,2,1,2,1]]',
      '[["2024-01-01T00:00:00+05:30",1,2,1,2,1]]',
      '[["2026-10-22T00:00:00+05:30",1,2,1,-2,1]]',
      '[["2026-10-22T00:00:00+05:30",1,2,1,2,1],["2026-10-22T00:00:00+05:30",1,2,1,2,1]]',
    ])
      expect(
        (
          await setup('{"status":"success","data":{"candles":' + candle + '}}').provider.history(
            instrument,
          )
        ).status,
      ).toBe('unavailable');
  });
  it('integrates the primary gateway without enabling Yahoo, durable retention or close jobs', async () => {
    const { fetcher, cache } = setup();
    const gateway = new LiveMarketGateway(
      parseEnv(config),
      cache,
      marketInstrumentMaster,
      new ProviderTransport(fetcher),
      () => time,
    );
    expect(gateway.capability(instrument)).toMatchObject({
      display: true,
      quotes: false,
      closes: false,
    });
    expect(gateway.canDisplayObservation(instrument, 'Yahoo wrapper')).toBe(false);
    expect(gateway.canDisplayObservation(instrument, 'Upstox · read-only local market data')).toBe(
      true,
    );
    expect(gateway.canDisplayObservation(instrument, 'Unknown')).toBe(false);
    expect(gateway.canDisplayObservation(instrument, 'CoinGecko Demo')).toBe(false);
    expect(await gateway.quotes([instrument])).toHaveLength(1);
    expect((await gateway.history({ ...instrument, id: 'UNKNOWN:NSE' })).status).toBe(
      'unavailable',
    );
    await gateway.drain();
  });
});
