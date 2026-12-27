import { createHash } from 'node:crypto';
import Parser from 'rss-parser';
import type { Instrument } from '@folio/shared';
import { classify } from './classification.ts';

export const hash = (value: string) => createHash('sha256').update(value).digest('hex');
export const normalize = (value: string) =>
  value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Ambiguous short/common tokens require an explicit ticker prefix or full company-name match.
const stoplist = new Set([
  'a',
  'i',
  'it',
  'on',
  'all',
  'in',
  'as',
  'at',
  'for',
  'by',
  'to',
  'of',
  'is',
  'are',
  'an',
  'sol',
  'eth',
]);
const names: Readonly<Record<string, readonly string[]>> = {
  TCS: ['Tata Consultancy Services'],
  INFY: ['Infosys'],
  RELIANCE: ['Reliance Industries'],
  AAPL: ['Apple Inc', 'Apple Inc.'],
  MSFT: ['Microsoft'],
  VTI: ['Vanguard Total Stock Market ETF', 'Vanguard Morningstar Total Stock Market ETF'],
  VOO: ['Vanguard S&P 500 ETF'],
  SCHB: ['Schwab U.S. Broad Market ETF'],
  BTC: ['Bitcoin'],
  ETH: ['Ethereum'],
  SOL: ['Solana'],
};
export function tagInstruments(
  headline: string,
  snippet: string | null,
  master: readonly Instrument[],
) {
  const text = normalize(headline + ' ' + (snippet ?? ''));
  return master
    .filter((i) => {
      const symbol = normalize(i.symbol);
      const explicit = new RegExp(
        '(?:^|[^\\p{L}\\p{N}_])(?:\\$' +
          escape(symbol) +
          '|' +
          escape(normalize(i.exchange)) +
          '\\s*:\\s*' +
          escape(symbol) +
          '|' +
          escape(normalize(i.id)) +
          ')(?![\\p{L}\\p{N}_])',
        'u',
      ).test(text);
      const tokens = [
        i.name,
        i.providerId,
        ...(names[i.symbol] ?? []),
        ...(!stoplist.has(symbol) && symbol.length >= 3 ? [i.symbol] : []),
      ];
      const nameMatch = tokens.some((token) =>
        new RegExp(
          '(?:^|[^\\p{L}\\p{N}_])' + escape(normalize(token)) + '(?![\\p{L}\\p{N}_])',
          'u',
        ).test(text),
      );
      if (!explicit && !nameMatch) return false;
      // Explicit exchange evidence must not silently select both venues of the same issuer.
      const venues = [
        ...text.matchAll(
          /(?:\b(nse|bse)\s*:\s*([a-z0-9.&-]+)\b|\b([a-z0-9.&-]+)\s*:\s*(nse|bse)\b)/gu,
        ),
      ]
        .filter((match) => (match[2] ?? match[3]) === symbol)
        .map((match) => match[1] ?? match[4]);
      const providerMatches = master.filter(
        (candidate) =>
          candidate.symbol === i.symbol &&
          new RegExp(
            '(?:^|[^\\p{L}\\p{N}_])' +
              escape(normalize(candidate.providerId)) +
              '(?![\\p{L}\\p{N}_])',
            'u',
          ).test(text),
      );
      return (
        (!venues.length || venues.includes(normalize(i.exchange))) &&
        (!providerMatches.length || providerMatches.some((candidate) => candidate.id === i.id))
      );
    })
    .map((i) => i.id)
    .sort();
}
export function safeArticleUrl(raw: string) {
  const url = new URL(raw);
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.port ||
    raw.length > 2000 ||
    /[\u0000-\u001f\u007f]/u.test(raw)
  )
    throw new Error('Unsafe article URL');
  if (
    /^(localhost|localhost\.)$|\.(local|localhost|internal)\.?$/i.test(url.hostname) ||
    /^\d+(\.\d+){3}$/.test(url.hostname) ||
    url.hostname.includes(':') ||
    !url.hostname.includes('.')
  )
    throw new Error('Unsafe article host');
  return url.href;
}
export function canonicalArticleUrl(raw: string) {
  const url = new URL(safeArticleUrl(raw));
  url.hash = '';
  for (const key of [...url.searchParams.keys()])
    if (/^(utm_|gclid$|fbclid$)/i.test(key)) url.searchParams.delete(key);
  url.searchParams.sort();
  return url.href;
}
const plain = (value: string) =>
  value
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/gu, '')
    .trim();
export type ParsedArticle = {
  id: string;
  canonicalUrl: string;
  titleHash: string;
  headline: string;
  snippet: string | null;
  url: string;
  publishedAt: Date;
  instruments: string[];
  countries: string[];
  topics: string[];
  classification: string;
};
export async function parseFeed(
  xml: string,
  master: readonly Instrument[],
  now: Date,
  boardOwnedOnly = false,
  nationalTopic?: 'inflation' | 'employment',
  source?: string,
): Promise<{ articles: ParsedArticle[]; rejected: number }> {
  if (Buffer.byteLength(xml) > 256 * 1024 || /<!\s*(DOCTYPE|ENTITY)/i.test(xml))
    throw new Error('Unsafe feed');
  const result = await new Parser({ timeout: 5000 }).parseString(xml);
  if (!Array.isArray(result.items) || result.items.length > 200) throw new Error('Invalid feed');
  const articles: ParsedArticle[] = [],
    seen = new Set<string>();
  let rejected = 0;
  for (const item of result.items.slice(0, 25)) {
    try {
      if (
        typeof item.title !== 'string' ||
        typeof item.link !== 'string' ||
        typeof item.isoDate !== 'string'
      )
        throw new Error('Missing metadata');
      const headline = plain(item.title),
        url = safeArticleUrl(item.link),
        publishedAt = new Date(item.isoDate);
      const prefix: Record<string, string> = {
        sec: 'https://www.sec.gov/newsroom/press-releases/',
        nist: 'https://www.nist.gov/news-events/news/',
        ftc: 'https://www.ftc.gov/news-events/news/press-releases/',
        'bitcoin-core': 'https://github.com/bitcoin/bitcoin/releases/tag/',
      };
      const limited = source ? prefix[source] : undefined;
      if (limited && !url.startsWith(limited)) throw Error('Unverified release URL');
      if (
        boardOwnedOnly &&
        (new URL(url).hostname !== 'www.federalreserve.gov' ||
          !new URL(url).pathname.startsWith('/newsevents/pressreleases/') ||
          /copyright|©|all rights reserved|third[- ]party (?:content|material)/i.test(
            item.title + ' ' + (item.content ?? ''),
          ))
      )
        throw new Error('Content entitlement unavailable');
      if (
        nationalTopic &&
        (new URL(url).hostname !== 'www.bls.gov' ||
          !new URL(url).pathname.startsWith('/news.release/'))
      )
        throw new Error('Unexpected national release link');
      if (
        !headline ||
        headline.length > 500 ||
        !Number.isFinite(publishedAt.getTime()) ||
        publishedAt > now
      )
        throw new Error('Invalid metadata');
      // Old feed items are outside our retention window, not evidence of a broken publisher.
      if (publishedAt.getTime() < now.getTime() - 30 * 86400000) continue;
      // A long excerpt is omitted, never rewritten/truncated into publisher-approved content.
      const candidate = typeof item.contentSnippet === 'string' ? plain(item.contentSnippet) : '';
      const snippet = !limited && candidate && candidate.length <= 300 ? candidate : null;
      const canonicalUrl = canonicalArticleUrl(url),
        titleHash = hash(normalize(headline));
      if (seen.has(canonicalUrl) || seen.has(titleHash)) continue;
      seen.add(canonicalUrl);
      seen.add(titleHash);
      const instruments = tagInstruments(headline, snippet, master);
      articles.push({
        id: hash(canonicalUrl),
        canonicalUrl,
        titleHash,
        headline,
        snippet,
        url,
        publishedAt,
        instruments,
        ...classify(
          headline,
          snippet,
          nationalTopic,
          master.filter((i) => instruments.includes(i.id)).map((i) => i.assetClass),
          source,
        ),
      });
    } catch {
      rejected++;
    }
  }
  return { articles, rejected };
}
