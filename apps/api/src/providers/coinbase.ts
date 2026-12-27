import { z } from 'zod';
import {
  Instrument,
  Quote as QuoteSchema,
  PriceHistory as HistorySchema,
  MarketMetrics,
} from '@folio/shared';
import type { Env } from '../config/env.ts';
import { CachedProvider } from '../services/market-cache.ts';
import type { MarketCache } from '../services/market-cache.ts';
import { ProviderTransport, ProviderUnavailable } from './transport.ts';
import { parseExact, exactPrice } from './exact.ts';
import { quoteFreshness } from './calendars.ts';

const legacy = { BTC: 'bitcoin', ETH: 'ethereum', SOL: 'solana' } as const;
export function coinbaseIdentity(i: Instrument) {
  if (
    i.exchange !== 'CRYPTO' ||
    i.assetClass !== 'crypto' ||
    i.currency !== 'USD' ||
    !/^[A-Z0-9]{1,30}$/.test(i.symbol) ||
    i.id !== i.symbol + ':CRYPTO'
  )
    return null;
  if (
    i.provider === 'coingecko' &&
    Object.entries(legacy).some(([symbol, id]) => symbol === i.symbol && id === i.providerId)
  )
    return i.symbol + '-USD';
  if (
    i.provider === 'coinbase' &&
    i.providerId === i.symbol + '-USD' &&
    i.metadataSource.startsWith('Coinbase products + currencies')
  )
    return i.providerId;
  return null;
}
const productSchema = z
  .array(
    z.object({
      id: z.string(),
      base_currency: z.string(),
      quote_currency: z.string(),
      status: z.string(),
      trading_disabled: z.boolean().optional(),
    }),
  )
  .max(5000);
const currencySchema = z
  .array(
    z.object({
      id: z.string(),
      name: z.string().min(1).max(200),
      details: z.object({ type: z.string() }),
    }),
  )
  .max(5000);
const tickerSchema = z.object({
  price: z.string(),
  bid: z.string().optional(),
  ask: z.string().optional(),
  time: z.iso.datetime({ offset: true }),
});
const statsSchema = z.object({
  open: z.string(),
  high: z.string(),
  low: z.string(),
  volume: z.string(),
});
type Quote = z.infer<typeof QuoteSchema>;
const snapshotSchema = z.strictObject({ quote: QuoteSchema, metrics: MarketMetrics });
const unavailable = (): PriceHistory => ({
  status: 'unavailable',
  reason: 'Crypto price history is unavailable.',
  label: 'Coinbase Exchange daily closes (UTC); gaps are not filled. Not portfolio performance.',
  points: [],
  source: null,
  fixture: false,
});
type PriceHistory = z.infer<typeof HistorySchema>;
export class CoinbaseProvider {
  private readonly env: Env;
  private readonly cache: MarketCache;
  private readonly cached: CachedProvider;
  private readonly transport: ProviderTransport;
  private readonly now: () => Date;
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
  }
  supports(i: Instrument) {
    return Boolean(this.env.COINBASE_LOCAL_MARKET_DATA && coinbaseIdentity(i));
  }
  private async text(path: string) {
    if (!this.env.COINBASE_LOCAL_MARKET_DATA) throw new ProviderUnavailable('NOT_CONFIGURED');
    if (
      (await this.cache.increment(
        this.env.CACHE_NAMESPACE + ':coinbase:budget:' + Math.floor(this.now().getTime() / 60000),
        120,
      )) > 20
    )
      throw new ProviderUnavailable('RATE_LIMITED');
    return this.transport.text('https://api.exchange.coinbase.com' + path, {
      Accept: 'application/json',
      'User-Agent': 'Folio local personal market access',
    });
  }
  async discover(query: string): Promise<Instrument[]> {
    if (!this.env.COINBASE_LOCAL_MARKET_DATA || !query.trim()) return [];
    const registry = await this.cached.get(
      'coinbase:identities',
      async () => {
        const [products, currencies] = await Promise.all([
          this.text('/products').then((s) => productSchema.parse(parseExact(s))),
          this.text('/currencies').then((s) => currencySchema.parse(parseExact(s))),
        ]);
        const ids = new Set<string>();
        const rows: Instrument[] = [];
        for (const product of products) {
          if (
            product.quote_currency !== 'USD' ||
            product.status !== 'online' ||
            product.trading_disabled ||
            !/^[A-Z0-9]{1,30}$/.test(product.base_currency) ||
            product.id !== product.base_currency + '-USD'
          )
            continue;
          const match = currencies.filter(
            (c) => c.id === product.base_currency && c.details.type === 'crypto',
          );
          if (match.length !== 1 || ids.has(product.base_currency)) continue;
          ids.add(product.base_currency);
          rows.push(
            Instrument.parse({
              id: product.base_currency + ':CRYPTO',
              symbol: product.base_currency,
              name: match[0]!.name,
              exchange: 'CRYPTO',
              currency: 'USD',
              assetClass: 'crypto',
              sector: 'Unknown',
              provider: 'coinbase',
              providerId: product.id,
              metadataSource:
                'Coinbase products + currencies · ' + this.now().toISOString().slice(0, 10),
            }),
          );
        }
        return rows;
      },
      (v) => Instrument.array().max(5000).parse(v),
      3600,
      3600,
      'coinbase',
    );
    if (!registry) throw new ProviderUnavailable('SEARCH_UNAVAILABLE');
    const q = query.normalize('NFKC').trim().toLowerCase();
    return registry.value
      .filter((i) =>
        [i.symbol, i.name, i.id, i.providerId].some((s) => s.toLowerCase().includes(q)),
      )
      .sort(
        (a, b) =>
          Number(b.symbol.toLowerCase() === q) - Number(a.symbol.toLowerCase() === q) ||
          (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
      )
      .slice(0, 30);
  }
  private async snapshot(i: Instrument) {
    if (!this.supports(i)) return null;
    const key = coinbaseIdentity(i)!;
    return this.cached.get(
      'coinbase:snapshot:' + key,
      async () => {
        const ticker = tickerSchema.parse(
          parseExact(await this.text('/products/' + key + '/ticker')),
        );
        const asOf = new Date(ticker.time);
        if (asOf > this.now()) throw new ProviderUnavailable('INVALID_TIMESTAMP');
        let stats: z.infer<typeof statsSchema> | null = null;
        try {
          stats = statsSchema.parse(parseExact(await this.text('/products/' + key + '/stats')));
        } catch {
          /* A failed statistics request never invents a reference price. */
        }
        const value = (v: string | undefined) => {
          try {
            return v === undefined ? null : exactPrice(v);
          } catch {
            return null;
          }
        };
        const quote = QuoteSchema.parse({
          instrumentId: i.id,
          currency: 'USD',
          price: exactPrice(ticker.price),
          referencePrice: value(stats?.open),
          referencePeriod: 'rolling-24h',
          source: 'Coinbase Exchange · local personal market data',
          asOf: asOf.toISOString(),
          status: quoteFreshness(i, asOf, this.now()),
          fixture: false,
        });
        return {
          quote,
          metrics: MarketMetrics.parse({
            period: 'rolling-24h',
            asOf: quote.asOf,
            source: 'Coinbase Exchange',
            open: value(stats?.open),
            high: value(stats?.high),
            low: value(stats?.low),
            previousClose: null,
            volume: value(stats?.volume),
            averagePrice: null,
            yearHigh: null,
            yearLow: null,
            bid: value(ticker.bid),
            ask: value(ticker.ask),
            buyQuantity: null,
            sellQuantity: null,
            lowerCircuit: null,
            upperCircuit: null,
            pe: null,
            pb: null,
            ratiosCheckedAt: null,
          }),
        };
      },
      (v) => snapshotSchema.parse(v),
      30,
      300,
      'coinbase',
    );
  }
  async quotes(instruments: readonly Instrument[]) {
    if (instruments.length > 25) throw new ProviderUnavailable('BATCH_LIMIT');
    const rows: Quote[] = [];
    // Sequential admission bounds public-provider concurrency for a holdings read.
    for (const i of new Map(
      instruments.filter((i) => this.supports(i)).map((i) => [i.id, i]),
    ).values()) {
      const result = await this.snapshot(i);
      if (!result) continue;
      rows.push({
        ...result.value.quote,
        status: result.stale
          ? 'stale'
          : quoteFreshness(i, new Date(result.value.quote.asOf), this.now()),
      });
    }
    return rows;
  }
  async metrics(i: Instrument) {
    return (await this.snapshot(i))?.value.metrics ?? null;
  }
  async history(i: Instrument): Promise<PriceHistory> {
    if (!this.supports(i)) return unavailable();
    const today = this.now().toISOString().slice(0, 10),
      end = new Date(today + 'T00:00:00Z'),
      start = new Date(end.getTime() - 299 * 86400000);
    const result = await this.cached.get(
      'coinbase:history:' + i.id + ':' + today,
      async () => {
        const query = new URLSearchParams({
          granularity: '86400',
          start: start.toISOString(),
          end: end.toISOString(),
        });
        const rows = z
          .array(z.tuple([z.string(), z.string(), z.string(), z.string(), z.string(), z.string()]))
          .max(300)
          .parse(
            parseExact(await this.text('/products/' + coinbaseIdentity(i)! + '/candles?' + query)),
          );
        const dates = new Set<string>();
        const points: PriceHistory['points'] = [];
        for (const row of rows) {
          if (!/^\d{10}$/.test(row[0])) throw new ProviderUnavailable('INVALID_TIMESTAMP');
          const time = Number(row[0]) * 1000; // Epoch only; financial fields remain Decimal strings.
          if (time % 86400000 !== 0) throw new ProviderUnavailable('INVALID_TIMESTAMP');
          const date = new Date(time).toISOString().slice(0, 10);
          if (time < start.getTime() || date >= today) continue;
          if (dates.has(date)) throw new ProviderUnavailable('DUPLICATE_DATE');
          dates.add(date);
          points.push({ date, price: exactPrice(row[4]) });
        }
        if (!points.length) throw new ProviderUnavailable('EMPTY_HISTORY');
        return HistorySchema.parse({
          ...unavailable(),
          status: 'available',
          reason: null,
          points: points.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)),
          source: 'Coinbase Exchange · daily UTC closes',
        });
      },
      (v) => HistorySchema.parse(v),
      300,
      600,
      'coinbase',
    );
    return result?.value ?? unavailable();
  }
  async drain() {
    await this.cached.drain();
  }
}
