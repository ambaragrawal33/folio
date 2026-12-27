import { z } from 'zod';
import { Quote, PriceHistory, MarketMetrics, FinancialString, OutputDecimal } from '@folio/shared';
import type { Instrument } from '@folio/shared';
import type { Env } from '../config/env.ts';
import { CachedProvider } from '../services/market-cache.ts';
import type { MarketCache } from '../services/market-cache.ts';
import { ProviderTransport, ProviderUnavailable } from './transport.ts';
import { parseExact, exactPrice } from './exact.ts';
import { quoteFreshness, exchangeDate } from './calendars.ts';
import { UpstoxDiscovery } from './upstox-discovery.ts';

// Exact ISIN/venue/symbol matches in Upstox's official NSE/BSE BOD files,
// verified 2026-10-23. Canonical IDs and existing ledger metadata are unchanged.
export const upstoxIdentities = [
  { id: 'TCS:NSE', symbol: 'TCS', exchange: 'NSE', alias: 'TCS.NS', key: 'NSE_EQ|INE467B01029' },
  { id: 'INFY:NSE', symbol: 'INFY', exchange: 'NSE', alias: 'INFY.NS', key: 'NSE_EQ|INE009A01021' },
  { id: 'TCS:BSE', symbol: 'TCS', exchange: 'BSE', alias: 'TCS.BO', key: 'BSE_EQ|INE467B01029' },
  { id: 'INFY:BSE', symbol: 'INFY', exchange: 'BSE', alias: 'INFY.BO', key: 'BSE_EQ|INE009A01021' },
  {
    id: 'RELIANCE:BSE',
    symbol: 'RELIANCE',
    exchange: 'BSE',
    alias: 'RELIANCE.BO',
    key: 'BSE_EQ|INE002A01018',
  },
] as const;
const rowSchema = z
  .object({
    instrument_token: z.string(),
    symbol: z.string(),
    last_price: z.string(),
    last_trade_time: z.string(),
    prev_close_price: z.string().nullable().optional(),
  })
  .passthrough();
const snapshotSchema = Quote.extend({ metrics: MarketMetrics.nullable().default(null) });
const ratioSchema = z.strictObject({
  pe: OutputDecimal.nullable(),
  pb: OutputDecimal.nullable(),
  checkedAt: z.iso.datetime(),
});
export function upstoxIdentity(i: Instrument) {
  const known = upstoxIdentities.find(
    (m) =>
      m.id === i.id &&
      m.symbol === i.symbol &&
      m.exchange === i.exchange &&
      m.alias === i.providerId,
  );
  if (known && i.provider === 'yahoo' && i.assetClass === 'equity' && i.currency === 'INR')
    return known.key;
  if (
    i.provider === 'upstox' &&
    i.currency === 'INR' &&
    ['equity', 'etf'].includes(i.assetClass) &&
    ['NSE', 'BSE'].includes(i.exchange) &&
    /^[A-Z0-9.&-]{1,40}$/.test(i.symbol) &&
    i.id === i.symbol + ':' + i.exchange &&
    i.metadataSource.startsWith('Upstox instrument search') &&
    new RegExp(
      '^' + i.exchange + '_EQ\\|IN' + (i.assetClass === 'etf' ? 'F' : 'E') + '[A-Z0-9]{9}$',
    ).test(i.providerId)
  )
    return i.providerId;
  return null;
}
function metricsOf(row: Record<string, unknown>, asOf: string) {
  const value = (v: unknown) => {
    const p = FinancialString.safeParse(v);
    return p.success ? exactPrice(p.data) : null;
  };
  const ohlc = z
    .object({ open: z.unknown(), high: z.unknown(), low: z.unknown() })
    .safeParse(row['ohlc']);
  const depth = z
    .object({
      buy: z.array(z.object({ price: z.unknown() })).max(10),
      sell: z.array(z.object({ price: z.unknown() })).max(10),
    })
    .safeParse(row['depth']);
  return MarketMetrics.parse({
    asOf,
    source: 'Upstox',
    open: value(ohlc.success ? ohlc.data.open : null),
    high: value(ohlc.success ? ohlc.data.high : null),
    low: value(ohlc.success ? ohlc.data.low : null),
    previousClose: value(row['prev_close_price']),
    volume: value(row['volume']),
    averagePrice: value(row['average_price']),
    yearHigh: value(row['year_high']),
    yearLow: value(row['year_low']),
    bid: value(depth.success ? depth.data.buy[0]?.price : null),
    ask: value(depth.success ? depth.data.sell[0]?.price : null),
    buyQuantity: value(row['total_buy_quantity']),
    sellQuantity: value(row['total_sell_quantity']),
    lowerCircuit: value(row['lower_circuit_limit']),
    upperCircuit: value(row['upper_circuit_limit']),
    pe: null,
    pb: null,
    ratiosCheckedAt: null,
  });
}
const responseSchema = z.object({
  status: z.literal('success'),
  data: z.record(z.string(), z.unknown()),
});
const candlesSchema = z.object({
  status: z.literal('success'),
  data: z.object({
    candles: z
      .array(
        z
          .tuple([z.string(), z.string(), z.string(), z.string(), z.string(), z.string()])
          .rest(z.string()),
      )
      .max(400),
  }),
});
const historyUnavailable = (): z.infer<typeof PriceHistory> => ({
  status: 'unavailable',
  reason: 'Upstox price history is unavailable. Retry later.',
  label: 'Provider-reported daily closes; adjustment basis unverified. Not portfolio performance.',
  points: [],
  source: null,
  fixture: false,
});
export class UpstoxProvider {
  private readonly cached: CachedProvider;
  private readonly env: Env;
  private readonly cache: MarketCache;
  private readonly transport: ProviderTransport;
  private readonly now: () => Date;
  private readonly discovery: UpstoxDiscovery;
  constructor(
    env: Env,
    cache: MarketCache,
    transport = new ProviderTransport(),
    now = () => new Date(),
  ) {
    this.env = env;
    this.cache = cache;
    this.transport = transport;
    this.now = now;
    this.cached = new CachedProvider(cache, env.CACHE_NAMESPACE, () => now().getTime());
    this.discovery = new UpstoxDiscovery(
      this.cached,
      (url) => this.text(url),
      (url) => this.transport.text(url),
      now,
    );
  }
  supports(i: Instrument) {
    return Boolean(this.env.UPSTOX_ANALYTICS_TOKEN && upstoxIdentity(i));
  }
  async discover(query: string) {
    return this.env.UPSTOX_ANALYTICS_TOKEN ? this.discovery.search(query) : [];
  }
  private async text(address: string, signal?: AbortSignal) {
    // No credentials in URLs, returned contracts, cache entries or exception text.
    if (!this.env.UPSTOX_ANALYTICS_TOKEN) throw new ProviderUnavailable('NOT_CONFIGURED');
    const minute = Math.floor(this.now().getTime() / 60000);
    if (
      (await this.cache.increment(this.env.CACHE_NAMESPACE + ':upstox:budget:' + minute, 120)) > 20
    )
      throw new ProviderUnavailable('RATE_LIMITED');
    return this.transport.text(
      address,
      { Authorization: 'Bearer ' + this.env.UPSTOX_ANALYTICS_TOKEN, Accept: 'application/json' },
      signal,
    );
  }
  async quotes(instruments: readonly Instrument[], signal?: AbortSignal) {
    return (await this.snapshots(instruments, signal)).map(
      ({ metrics: _metrics, ...quote }) => quote,
    );
  }
  private async snapshots(instruments: readonly Instrument[], signal?: AbortSignal) {
    if (instruments.length > 25) throw new ProviderUnavailable('BATCH_LIMIT');
    const eligible = [
      ...new Map(instruments.filter((i) => this.supports(i)).map((i) => [i.id, i])).values(),
    ];
    let batch: Promise<Record<string, unknown>> | undefined;
    const fetchBatch = () =>
      (batch ??= (async () => {
        const keys = eligible.map((i) => upstoxIdentity(i)!).sort();
        const address = new URL('https://api.upstox.com/v3/market-quote/quotes');
        address.searchParams.set('instrument_key', keys.join(','));
        return responseSchema.parse(parseExact(await this.text(address.toString(), signal))).data;
      })());
    const results = await Promise.all(
      eligible.map(async (i) => {
        const identity = upstoxIdentity(i)!;
        const result = await this.cached.get(
          'upstox:quote:' + i.id,
          async () => {
            const response = await fetchBatch();
            const rows = Object.values(response).flatMap((raw) => {
              const parsed = rowSchema.safeParse(raw);
              return parsed.success && parsed.data.instrument_token === identity
                ? [parsed.data]
                : [];
            });
            if (rows.length !== 1 || rows[0]!.symbol !== i.symbol)
              throw new ProviderUnavailable('IDENTITY_MISMATCH');
            const row = rows[0]!;
            if (!/^\d{13}$/.test(row.last_trade_time))
              throw new ProviderUnavailable('INVALID_TIMESTAMP');
            const asOf = new Date(Number(row.last_trade_time)); // timestamp only; money stays Decimal.
            if (!Number.isFinite(asOf.getTime()) || asOf > this.now())
              throw new ProviderUnavailable('INVALID_TIMESTAMP');
            return snapshotSchema.parse({
              instrumentId: i.id,
              currency: i.currency,
              price: exactPrice(row.last_price),
              referencePrice:
                row.prev_close_price == null ? null : exactPrice(row.prev_close_price),
              referencePeriod: 'previous-close',
              source: 'Upstox · read-only local market data',
              asOf: asOf.toISOString(),
              status: quoteFreshness(i, asOf, this.now()),
              fixture: false,
              metrics: metricsOf(row, asOf.toISOString()),
            });
          },
          (value) => snapshotSchema.parse(value),
          30,
          300,
          'upstox',
        );
        if (
          !result ||
          result.value.instrumentId !== i.id ||
          result.value.currency !== i.currency ||
          result.value.fixture
        )
          return null;
        return {
          ...result.value,
          status: result.stale
            ? ('stale' as const)
            : quoteFreshness(i, new Date(result.value.asOf), this.now()),
        };
      }),
    );
    return results.filter((row): row is z.infer<typeof snapshotSchema> => row !== null);
  }
  async metrics(i: Instrument): Promise<MarketMetrics | null> {
    const snapshot = (await this.snapshots([i]))[0];
    if (!snapshot?.metrics) return null;
    if (i.assetClass !== 'equity') return snapshot.metrics;
    const key = upstoxIdentity(i)!;
    const ratios = await this.cached.get(
      'upstox:ratios:' + key,
      async () => {
        const response = z
          .object({
            status: z.literal('success'),
            data: z
              .array(z.object({ name: z.string(), company_value: z.string().nullable() }))
              .max(20),
          })
          .parse(
            parseExact(
              await this.text(
                'https://api.upstox.com/v2/fundamentals/' + key.split('|')[1]! + '/key-ratios',
              ),
            ),
          );
        const value = (name: string) => {
          const rows = response.data.filter((r) => r.name === name);
          const parsed = OutputDecimal.safeParse(rows.length === 1 ? rows[0]!.company_value : null);
          return parsed.success ? parsed.data : null;
        };
        return { pe: value('P/E'), pb: value('P/B'), checkedAt: this.now().toISOString() };
      },
      (v) => ratioSchema.parse(v),
      300,
      600,
      'upstox-fundamentals',
    );
    return {
      ...snapshot.metrics,
      pe: ratios?.value.pe ?? null,
      pb: ratios?.value.pb ?? null,
      ratiosCheckedAt: ratios?.value.checkedAt ?? null,
    };
  }
  async history(i: Instrument): Promise<z.infer<typeof PriceHistory>> {
    if (!this.supports(i)) return historyUnavailable();
    const to = exchangeDate(this.now(), i.exchange);
    const from = exchangeDate(new Date(this.now().getTime() - 365 * 86400000), i.exchange);
    const identity = upstoxIdentity(i)!;
    const result = await this.cached.get(
      'upstox:history:' + i.id + ':' + to,
      async () => {
        const data = candlesSchema.parse(
          parseExact(
            await this.text(
              'https://api.upstox.com/v3/historical-candle/' +
                encodeURIComponent(identity) +
                '/days/1/' +
                to +
                '/' +
                from,
            ),
          ),
        );
        const dates = new Set<string>();
        const points = data.data.candles
          .map((c) => {
            if (!z.iso.datetime({ offset: true }).safeParse(c[0]).success)
              throw new ProviderUnavailable('INVALID_DATE');
            const date = exchangeDate(new Date(c[0]), i.exchange);
            if (date < from || date > to || dates.has(date))
              throw new ProviderUnavailable('INVALID_DATE');
            dates.add(date);
            return { date, price: exactPrice(c[4]) };
          })
          .sort((a, b) => a.date.localeCompare(b.date));
        if (!points.length) throw new ProviderUnavailable('EMPTY_HISTORY');
        return PriceHistory.parse({
          status: 'available',
          reason: null,
          label: historyUnavailable().label,
          points,
          source: 'Upstox · daily candles · local personal use',
          fixture: false,
        });
      },
      (value) => PriceHistory.parse(value),
      300,
      600,
      'upstox',
    );
    return result?.value ?? historyUnavailable();
  }
  async drain() {
    await this.cached.drain();
  }
}
