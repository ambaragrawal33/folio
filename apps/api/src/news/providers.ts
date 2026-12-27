import type { Env } from '../config/env.ts';
import type { NewsSourceId } from '@folio/shared';
import { economicFeeds, syntheticEconomic } from './economic.ts';
import type { EconomicFeed } from './economic.ts';
export interface FeedProvider {
  id: NewsSourceId;
  name: string;
  enabled: boolean;
  fixture: boolean;
  reason: string | null;
  boardOwnedOnly?: boolean;
  nationalTopic?: 'inflation' | 'employment';
  economic?: EconomicFeed;
  read(
    etag: string | null,
    modified: string | null,
    signal: AbortSignal,
  ): Promise<{
    status: 200 | 304;
    xml: string | null;
    etag: string | null;
    modified: string | null;
  }>;
}
const urls: Record<string, string> = {
  sec: 'https://www.sec.gov/news/pressreleases.rss',
  ftc: 'https://www.ftc.gov/feeds/press-release.xml',
  nist: 'https://www.nist.gov/news-events/news/rss.xml',
  'bitcoin-core': 'https://github.com/bitcoin/bitcoin/releases.atom',
  yahoo: 'https://finance.yahoo.com/news/rssindex',
  marketwatch: 'https://feeds.content.dowjones.io/public/rss/mw_topstories',
  investing: 'https://www.investing.com/rss/news.rss',
  wsj: 'https://feeds.a.dj.com/rss/RSSMarketsMain.xml',
  bloomberg: 'https://feeds.bloomberg.com/markets/news.rss',
  'federal-reserve': 'https://www.federalreserve.gov/feeds/press_all.xml',
  'bls-cpi': 'https://www.bls.gov/feed/cpi.rss',
  'bls-employment': 'https://www.bls.gov/feed/empsit.rss',
  ...Object.fromEntries(Object.values(economicFeeds).map((f) => [f.id, f.url])),
};
export class RssTransport {
  private readonly fetcher: typeof fetch;
  constructor(fetcher: typeof fetch = fetch) {
    this.fetcher = fetcher;
  }
  async read(address: string, etag: string | null, modified: string | null, signal: AbortSignal) {
    if (!Object.values(urls).includes(address)) throw new Error('Feed address unavailable');
    const response = await this.fetcher(address, {
      redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
      headers: {
        Accept: 'application/rss+xml, application/xml, text/xml',
        'User-Agent': 'Folio-local-news/1.0',
        ...(etag && etag.length <= 500 && !/[\r\n]/.test(etag) ? { 'If-None-Match': etag } : {}),
        ...(modified && modified.length <= 100 && !/[\r\n]/.test(modified)
          ? { 'If-Modified-Since': modified }
          : {}),
      },
    });
    if (response.status === 304) {
      await response.body?.cancel();
      return { status: 304 as const, xml: null, etag, modified };
    }
    if (
      !response.ok ||
      !/\b(xml|rss|atom)\b/i.test(response.headers.get('content-type') ?? '') ||
      Number(response.headers.get('content-length') ?? '0') > 262144
    ) {
      await response.body?.cancel();
      throw new Error('Feed unavailable');
    }
    const reader = response.body?.getReader();
    if (!reader) throw new Error('Feed unavailable');
    let xml = '',
      bytes = 0;
    const decoder = new TextDecoder();
    try {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        bytes += chunk.value.byteLength;
        if (bytes > 262144) throw new Error('Feed exceeds bounds');
        xml += decoder.decode(chunk.value, { stream: true });
      }
      xml += decoder.decode();
    } finally {
      await reader.cancel().catch(() => {});
    }
    const header = (name: string, max: number) => {
      const value = response.headers.get(name);
      return value && value.length <= max && !/[\r\n]/.test(value) ? value : null;
    };
    return {
      status: 200 as const,
      xml,
      etag: header('etag', 500),
      modified: header('last-modified', 100),
    };
  }
}
export function newsProviders(env: Env): FeedProvider[] {
  if (env.LOCAL_FIXTURE_MODE || env.DEMO_MODE)
    return [
      {
        id: 'local-fixture',
        name: 'Folio synthetic news fixtures',
        enabled: true,
        fixture: true,
        reason: null,
        async read(_etag, _modified, signal) {
          signal.throwIfAborted();
          const date = new Date(Date.now() - 60000).toUTCString();
          const headlines = [
            'NSE:TCS — synthetic company update for workflow testing',
            'Apple Inc. and Microsoft — synthetic joint company update',
            'Bitcoin — synthetic digital-asset update',
            'Synthetic general market bulletin',
            'Ethereum — synthetic company and network bulletin',
          ];
          return {
            status: 200,
            etag: null,
            modified: null,
            xml:
              '<?xml version="1.0"?><rss version="2.0"><channel><title>Folio synthetic fixtures — not live news</title><link>https://example.invalid</link><description>Explicit isolated local/test/demo fixture</description>' +
              headlines
                .map(
                  (title, index) =>
                    '<item><title>' +
                    title +
                    '</title><link>https://example.invalid/folio-news/' +
                    index +
                    '</link><pubDate>' +
                    date +
                    '</pubDate><description>Synthetic fixture. Not a published news event; no market-data or news entitlement claim.</description></item>',
                )
                .join('') +
              '</channel></rss>',
          };
        },
      },
      ...Object.entries(economicFeeds).map(([economic, feed]) => ({
        id: feed.id,
        name: 'Synthetic ' + economic + ' figures',
        enabled: true,
        fixture: true,
        reason: null,
        economic: economic as EconomicFeed,
        async read(_etag: string | null, _modified: string | null, signal: AbortSignal) {
          signal.throwIfAborted();
          return {
            status: 200 as const,
            xml: syntheticEconomic(economic as EconomicFeed, new Date()),
            etag: null,
            modified: null,
          };
        },
      })),
    ];
  const transport = new RssTransport();
  return Object.entries(urls).map(([id, url]) => ({
    id: id as NewsSourceId,
    name: {
      sec: 'SEC',
      ftc: 'Federal Trade Commission',
      nist: 'NIST',
      'bitcoin-core': 'Bitcoin Core',
      yahoo: 'Yahoo Finance',
      marketwatch: 'MarketWatch',
      investing: 'Investing.com',
      wsj: 'Wall Street Journal',
      bloomberg: 'Bloomberg',
      'federal-reserve': 'Federal Reserve Board',
      'bls-cpi': 'BLS inflation releases',
      'bls-employment': 'BLS employment releases',
      'bls-cpi-data': 'BLS CPI figures',
      'bls-payroll-data': 'BLS payroll figures',
      'bls-unemployment-data': 'BLS unemployment figures',
    }[id]!,
    enabled:
      ['sec', 'nist', 'ftc', 'bitcoin-core'].includes(id) ||
      id === 'federal-reserve' ||
      id.startsWith('bls-'),
    fixture: false,
    ...(id === 'federal-reserve' ? { boardOwnedOnly: true } : {}),
    ...(id === 'bls-cpi'
      ? { nationalTopic: 'inflation' as const }
      : id === 'bls-employment'
        ? { nationalTopic: 'employment' as const }
        : {}),
    ...Object.entries(economicFeeds).reduce(
      (props, [kind, feed]) => (id === feed.id ? { economic: kind as EconomicFeed } : props),
      {} as { economic?: EconomicFeed },
    ),
    reason: ['sec', 'nist', 'ftc', 'bitcoin-core'].includes(id)
      ? 'Official release titles, dates and links only.'
      : id === 'federal-reserve'
        ? 'Official Board-owned macro/policy releases only; attributed public-domain metadata. No broad company-news coverage, third-party content or logos.'
        : id.startsWith('bls-')
          ? 'Official US national BLS program only; attributed public-domain metadata/data, no photos or emblem. No other-country or company-news coverage.'
          : id === 'yahoo'
            ? 'Feed URL returned404 on11 Oct2026; feed-specific display and retention permission remain unverified.'
            : 'Publisher-specific display and retention permission are not verified; no content ingestion is enabled.',
    read: (etag, modified, signal) => transport.read(url, etag, modified, signal),
  }));
}
