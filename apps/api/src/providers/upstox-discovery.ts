import { z } from 'zod';
import { Instrument } from '@folio/shared';
import type { CachedProvider } from '../services/market-cache.ts';
import { ProviderUnavailable } from './transport.ts';

const row = z.object({
  trading_symbol: z.string().regex(/^[A-Z0-9.&-]{1,40}$/),
  name: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .regex(/^[^\x00-\x1f\x7f]+$/),
  isin: z.string().regex(/^IN[EF][A-Z0-9]{9}$/),
  instrument_key: z.string(),
  exchange: z.enum(['NSE', 'BSE']),
  segment: z.enum(['NSE_EQ', 'BSE_EQ']),
  instrument_type: z.enum(['EQ', 'A', 'B', 'T', 'X', 'XT', 'E']),
});
const response = z.object({ status: z.literal('success'), data: z.array(z.unknown()).max(30) });
const etfRows = z.array(z.strictObject({ symbol: z.string(), isin: z.string() })).max(5000);

// Bounded RFC-style CSV handling: quoted commas/newlines and doubled quotes are preserved.
// This parses identity metadata only, never financial values.
export function parseEtfIdentities(csv: string) {
  if (csv.length > 262144) throw new ProviderUnavailable('RESPONSE_TOO_LARGE');
  const rows: string[][] = [];
  let field = '',
    record: string[] = [],
    quoted = false;
  for (let i = 0; i < csv.length; i++) {
    const c = csv[i]!;
    if (c === '"') {
      if (quoted && csv[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (c === ',' || c === '\n')) {
      record.push(field.replace(/\r$/, ''));
      field = '';
      if (c === '\n') {
        rows.push(record);
        record = [];
      }
    } else field += c;
  }
  if (quoted) throw new ProviderUnavailable('INVALID_METADATA');
  if (field || record.length) {
    record.push(field.replace(/\r$/, ''));
    rows.push(record);
  }
  const header = rows.shift()?.map((s) => s.replace(/^\uFEFF/, '').trim());
  const symbol = header?.indexOf('Symbol') ?? -1,
    isin = header?.indexOf('ISINNumber') ?? -1;
  if (symbol < 0 || isin < 0 || rows.length > 5000)
    throw new ProviderUnavailable('INVALID_METADATA');
  const values = rows
    .filter((r) => r.some(Boolean))
    .map((r) => ({ symbol: r[symbol]?.trim() ?? '', isin: r[isin]?.trim() ?? '' }));
  if (
    !values.length ||
    values.some((v) => !/^[A-Z0-9.&-]{1,40}$/.test(v.symbol) || !/^INF[A-Z0-9]{9}$/.test(v.isin))
  )
    throw new ProviderUnavailable('INVALID_METADATA');
  return etfRows.parse(values);
}

export class UpstoxDiscovery {
  private readonly cached: CachedProvider;
  private readonly text: (url: string) => Promise<string>;
  private readonly metadataText: (url: string) => Promise<string>;
  private readonly now: () => Date;
  constructor(
    cached: CachedProvider,
    text: (url: string) => Promise<string>,
    metadataText: (url: string) => Promise<string>,
    now: () => Date,
  ) {
    this.cached = cached;
    this.text = text;
    this.metadataText = metadataText;
    this.now = now;
  }
  async search(query: string): Promise<Instrument[]> {
    const q = query.normalize('NFKC').trim();
    if (!q || q.length > 50 || /[\x00-\x1f\x7f]/.test(q)) return [];
    const result = await this.cached.get(
      'upstox:discovery:' + encodeURIComponent(q.toLowerCase()),
      async () => {
        const url = new URL('https://api.upstox.com/v2/instruments/search');
        url.search = new URLSearchParams({
          query: q,
          exchanges: 'NSE,BSE',
          segments: 'EQ',
          records: '30',
          page_number: '1',
        }).toString();
        const data = response.parse(JSON.parse(await this.text(url.toString()))).data;
        let etfs: z.infer<typeof etfRows> = [];
        if (data.some((v) => row.safeParse(v).success && row.parse(v).isin.startsWith('INF'))) {
          const list = await this.cached.get(
            'nse:etf-identities',
            async () =>
              parseEtfIdentities(
                await this.metadataText(
                  'https://nsearchives.nseindia.com/content/equities/eq_etfseclist.csv',
                ),
              ),
            (v) => etfRows.parse(v),
            86400,
            86400,
            'nse-identities',
          );
          etfs = list?.value ?? [];
        }
        const candidates = new Map<string, Instrument>();
        const conflicts = new Set<string>();
        for (const raw of data) {
          const parsed = row.safeParse(raw);
          if (!parsed.success) continue;
          const v = parsed.data;
          if (v.segment !== v.exchange + '_EQ' || v.instrument_key !== v.segment + '|' + v.isin)
            continue;
          const etf = v.isin.startsWith('INF');
          if (etf && !etfs.some((e) => e.isin === v.isin && e.symbol === v.trading_symbol))
            continue;
          if (!etf && !['EQ', 'A', 'B', 'T', 'X', 'XT'].includes(v.instrument_type)) continue;
          const instrument = Instrument.parse({
            id: v.trading_symbol + ':' + v.exchange,
            symbol: v.trading_symbol,
            name: v.name,
            exchange: v.exchange,
            currency: 'INR',
            assetClass: etf ? 'etf' : 'equity',
            sector: 'Unknown',
            provider: 'upstox',
            providerId: v.instrument_key,
            metadataSource:
              'Upstox instrument search' +
              (etf ? ' + NSE ETF list' : '') +
              ' · ' +
              this.now().toISOString().slice(0, 10),
          });
          if (
            candidates.has(instrument.id) &&
            candidates.get(instrument.id)!.providerId !== instrument.providerId
          )
            conflicts.add(instrument.id);
          candidates.set(instrument.id, instrument);
        }
        return [...candidates.values()]
          .filter((i) => !conflicts.has(i.id))
          .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
      },
      (v) => Instrument.array().max(30).parse(v),
      60,
      300,
      'upstox',
    );
    if (!result) throw new ProviderUnavailable('SEARCH_UNAVAILABLE');
    return result.value;
  }
}
