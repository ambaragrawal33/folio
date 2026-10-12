import { describe, it, expect, vi } from 'vitest';
import {
  parseFeed,
  tagInstruments,
  safeArticleUrl,
  canonicalArticleUrl,
} from '../src/news/content.ts';
import { RssTransport, newsProviders } from '../src/news/providers.ts';
import { parseEnv } from '../src/config/env.ts';
import { instrumentMaster } from '../src/models/instrument-master.ts';
const now = new Date('2026-10-11T10:00:00Z');
const item = (
  title = 'Apple Inc.',
  link = 'https://example.test/article',
  date = 'Sun, 11 Oct 2026 09:00:00 GMT',
  description = 'Permitted short test snippet',
) =>
  `<item><title><![CDATA[${title}]]></title><link>${link.replaceAll('&', '&amp;')}</link><pubDate>${date}</pubDate><description><![CDATA[${description}]]></description></item>`;
const xml = (items: string) =>
  `<rss version="2.0"><channel><title>Explicit synthetic test feed</title>${items}</channel></rss>`;
describe('bounded canonical news content', () => {
  it('extracts only allowed metadata, resolves identities and strips markup without keeping full text', async () => {
    const parsed = await parseFeed(
      xml(
        item('Apple Inc.', 'https://example.test/article?utm_source=test#section') +
          '<item><title>Bitcoin</title><link>https://example.test/btc</link><pubDate>Sun, 11 Oct 2026 09:00:00 GMT</pubDate><content:encoded xmlns:content="http://purl.org/rss/1.0/modules/content/"><![CDATA[Full article must never be stored]]></content:encoded></item>',
      ),
      instrumentMaster,
      now,
    );
    expect(parsed.articles).toHaveLength(2);
    expect(parsed.articles[0]).toMatchObject({
      headline: 'Apple Inc.',
      snippet: 'Permitted short test snippet',
      canonicalUrl: 'https://example.test/article',
      instruments: ['AAPL:US'],
    });
    expect(JSON.stringify(parsed.articles)).not.toContain('Full article must never be stored');
    expect(parsed.rejected).toBe(0);
  });
  it('dedupes URL and normalized title and omits a long excerpt instead of rewriting it', async () => {
    const parsed = await parseFeed(
      xml(
        item('Apple Inc.', 'https://example.test/one', undefined, 'x'.repeat(301)) +
          item('  APPLE   INC. ', 'https://example.test/two') +
          item('Bitcoin', 'https://example.test/one?utm_source=x'),
      ),
      instrumentMaster,
      now,
    );
    expect(parsed.articles).toHaveLength(1);
    expect(parsed.articles[0]?.snippet).toBeNull();
  });
  it.each([
    '<!DOCTYPE rss [<!ENTITY x SYSTEM "file:///etc/passwd">]><rss/>',
    '<rss><channel>',
    'x'.repeat(262145),
  ])('rejects unsafe/malformed/big XML', async (unsafe) =>
    expect(parseFeed(unsafe, instrumentMaster, now)).rejects.toThrow(),
  );
  it('rejects bad/future/expired dates, missing fields and unsafe links while retaining valid peers', async () => {
    const parsed = await parseFeed(
      xml(
        item('Future', 'https://example.test/future', 'Mon, 12 Oct 2026 09:00:00 GMT') +
          item('Old', 'https://example.test/old', 'Sun, 01 Feb 2026 09:00:00 GMT') +
          item('Invalid', 'javascript:alert(1)') +
          '<item><title>No URL</title></item>' +
          item(),
      ),
      instrumentMaster,
      now,
    );
    expect(parsed.rejected).toBe(3);
    expect(parsed.articles).toHaveLength(1);
  });
  it('bounds item count and rejects overlarge feed collections', async () => {
    expect(
      (
        await parseFeed(
          xml(
            Array.from({ length: 30 }, (_, i) =>
              item('Story ' + i, 'https://example.test/' + i),
            ).join(''),
          ),
          instrumentMaster,
          now,
        )
      ).articles,
    ).toHaveLength(25);
    await expect(parseFeed(xml(item().repeat(201)), instrumentMaster, now)).rejects.toThrow();
  });
  it('matches canonical/explicit ticker/issuer aliases and disambiguates exchange evidence', () => {
    expect(tagInstruments('NSE:TCS', null, instrumentMaster)).toEqual(['TCS:NSE']);
    expect(tagInstruments('TCS:BSE', null, instrumentMaster)).toEqual(['TCS:BSE']);
    expect(tagInstruments('TCS.NS publishes news', null, instrumentMaster)).toEqual(['TCS:NSE']);
    expect(tagInstruments('TCS.BO publishes news', null, instrumentMaster)).toEqual(['TCS:BSE']);
    expect(tagInstruments('NSE:TCS and BSE:TCS', null, instrumentMaster)).toEqual([
      'TCS:BSE',
      'TCS:NSE',
    ]);
    expect(tagInstruments('Tata Consultancy Services', null, instrumentMaster)).toEqual([
      'TCS:BSE',
      'TCS:NSE',
    ]);
    expect(tagInstruments('$ETH and Solana', null, instrumentMaster)).toEqual([
      'ETH:CRYPTO',
      'SOL:CRYPTO',
    ]);
    expect(
      tagInstruments(
        'Microbitcoin and sol are not identifiers; apple harvest and TCStore',
        null,
        instrumentMaster,
      ),
    ).toEqual([]);
    expect(tagInstruments('Unrelated', 'Microsoft announces update', instrumentMaster)).toEqual([
      'MSFT:US',
    ]);
  });
  it.each([
    'javascript:alert(1)',
    'http://example.test',
    'https://u:p@example.test',
    'https://127.0.0.1',
    'https://localhost.',
    'https://internal.local',
    'https://[::1]',
    'https://example.test:8443',
  ])('rejects unsafe outbound link %s', (value) => expect(() => safeArticleUrl(value)).toThrow());
  it('canonicalizes only dedupe identity while preserving the original outbound link', () => {
    expect(canonicalArticleUrl('https://example.test/a?b=2&utm_source=x&a=1#x')).toBe(
      'https://example.test/a?a=1&b=2',
    );
    expect(safeArticleUrl('https://example.test/a?utm_source=x#x')).toBe(
      'https://example.test/a?utm_source=x#x',
    );
  });
});
describe('RSS capability and transport boundary', () => {
  const signal = () => new AbortController().signal;
  it('limits approved official content to Board releases without third-party copyright indicators', async () => {
    const parsed = await parseFeed(
      xml(
        item(
          'Official policy bulletin',
          'https://www.federalreserve.gov/newsevents/pressreleases/monetary20261011a.htm',
        ) +
          item('External material', 'https://other.test/news') +
          item(
            'Copyright third-party material',
            'https://www.federalreserve.gov/newsevents/pressreleases/other.htm',
          ) +
          item('Unapproved section', 'https://www.federalreserve.gov/logos/one.htm'),
      ),
      instrumentMaster,
      now,
      true,
    );
    expect(parsed.articles).toHaveLength(1);
    expect(parsed.rejected).toBe(3);
    expect(parsed.articles[0]?.headline).toBe('Official policy bulletin');
  });
  it('never enables unverified publishers and refuses arbitrary fetch hosts', async () => {
    const env = parseEnv({
      NODE_ENV: 'test',
      MONGODB_URI: 'mongodb://localhost/folio_news_test',
      REDIS_URL: 'redis://localhost',
      WEB_ORIGIN: 'http://localhost:5173',
    });
    expect(
      newsProviders(env)
        .filter((p) => p.enabled)
        .map((p) => p.id),
    ).toEqual([
      'federal-reserve',
      'bls-cpi',
      'bls-employment',
      'bls-cpi-data',
      'bls-payroll-data',
      'bls-unemployment-data',
    ]);
    expect(
      newsProviders(env)
        .filter((p) => p.id !== 'federal-reserve' && !p.id.startsWith('bls-'))
        .every((p) => !p.enabled && !p.fixture),
    ).toBe(true);
    const fetcher = vi.fn<typeof fetch>();
    await expect(
      new RssTransport(fetcher).read('https://evil.test/rss', null, null, signal()),
    ).rejects.toThrow();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('sends bounded conditional headers and handles 304 without a body', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 304 }));
    expect(
      await new RssTransport(fetcher).read(
        'https://finance.yahoo.com/news/rssindex',
        '"tag"',
        'yesterday',
        signal(),
      ),
    ).toMatchObject({ status: 304, xml: null });
    expect(fetcher.mock.calls[0]?.[1]).toMatchObject({
      redirect: 'error',
      headers: { 'If-None-Match': '"tag"', 'If-Modified-Since': 'yesterday' },
    });
  });
  it('reads XML, records validators, suppresses malformed cache headers and refuses html/errors/size', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response('<rss/>', { headers: { 'content-type': 'application/rss+xml', etag: 'ok' } }),
      );
    expect(
      await new RssTransport(fetcher).read(
        'https://finance.yahoo.com/news/rssindex',
        'bad\r\nheader',
        null,
        signal(),
      ),
    ).toMatchObject({ status: 200, xml: '<rss/>', etag: 'ok' });
    expect(fetcher.mock.calls[0]?.[1]?.headers).not.toHaveProperty('If-None-Match');
    for (const response of [
      new Response('html', { headers: { 'content-type': 'text/html' } }),
      new Response(null, { status: 503 }),
      new Response('x', {
        headers: { 'content-type': 'application/xml', 'content-length': '262145' },
      }),
      new Response('x'.repeat(262145), { headers: { 'content-type': 'application/xml' } }),
      new Response(null, { headers: { 'content-type': 'application/xml' } }),
    ]) {
      fetcher.mockResolvedValue(response);
      await expect(
        new RssTransport(fetcher).read(
          'https://finance.yahoo.com/news/rssindex',
          null,
          null,
          signal(),
        ),
      ).rejects.toThrow();
    }
  });
});
