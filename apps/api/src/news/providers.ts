import type { Env } from '../config/env.ts';
import type { NewsSourceId } from '@folio/shared';
export interface FeedProvider {
  id: NewsSourceId;
  name: string;
  enabled: boolean;
  fixture: boolean;
  reason: string | null;
  boardOwnedOnly?: boolean;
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
  yahoo: 'https://finance.yahoo.com/news/rssindex',
  marketwatch: 'https://feeds.content.dowjones.io/public/rss/mw_topstories',
  investing: 'https://www.investing.com/rss/news.rss',
  wsj: 'https://feeds.a.dj.com/rss/RSSMarketsMain.xml',
  bloomberg: 'https://feeds.bloomberg.com/markets/news.rss',
  'federal-reserve': 'https://www.federalreserve.gov/feeds/press_all.xml',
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
    ];
  const transport = new RssTransport();
  return Object.entries(urls).map(([id, url]) => ({
    id: id as NewsSourceId,
    name: {
      yahoo: 'Yahoo Finance',
      marketwatch: 'MarketWatch',
      investing: 'Investing.com',
      wsj: 'Wall Street Journal',
      bloomberg: 'Bloomberg',
      'federal-reserve': 'Federal Reserve Board',
    }[id]!,
    enabled: id === 'federal-reserve',
    fixture: false,
    ...(id === 'federal-reserve' ? { boardOwnedOnly: true } : {}),
    reason:
      id === 'federal-reserve'
        ? 'Official Board-owned macro/policy releases only; attributed public-domain metadata. No broad company-news coverage, third-party content or logos.'
        : id === 'yahoo'
          ? 'Feed URL returned404 on11 Oct2026; feed-specific display and retention permission remain unverified.'
          : 'Publisher-specific display and retention permission are not verified; no content ingestion is enabled.',
    read: (etag, modified, signal) => transport.read(url, etag, modified, signal),
  }));
}
