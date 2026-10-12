import Parser from 'rss-parser';
import { EconomicRelease } from '@folio/shared';
import type { NewsSourceId } from '@folio/shared';
import { decimal, serialize } from '../services/financial/decimal.ts';
export type EconomicFeed = 'cpi' | 'payroll' | 'unemployment';
export const economicFeeds = {
  cpi: {
    id: 'bls-cpi-data',
    url: 'https://www.bls.gov/feed/cpi_latest.rss',
    program: 'https://www.bls.gov/cpi/',
  },
  payroll: {
    id: 'bls-payroll-data',
    url: 'https://www.bls.gov/feed/ces_latest.rss',
    program: 'https://www.bls.gov/ces/',
  },
  unemployment: {
    id: 'bls-unemployment-data',
    url: 'https://www.bls.gov/feed/cps_latest.rss',
    program: 'https://www.bls.gov/cps/',
  },
} as const;
const definitions = [
  {
    feed: 'cpi',
    metric: 'cpi-monthly',
    label: 'US CPI-U all items — monthly change',
    seriesId: 'CUSR0000SA0',
    view: 'pct_1mth',
    basis: '1-month percent change, seasonally adjusted',
    unit: 'percent',
    adjustment: 'SA',
  },
  {
    feed: 'cpi',
    metric: 'cpi-yearly',
    label: 'US CPI-U all items — annual change',
    seriesId: 'CUUR0000SA0',
    view: 'pct_12mths',
    basis: '12-month percent change, not seasonally adjusted',
    unit: 'percent',
    adjustment: 'NSA',
  },
  {
    feed: 'payroll',
    metric: 'payroll-change',
    label: 'US nonfarm payroll — monthly change',
    seriesId: 'CES0000000001',
    view: 'net_1mth',
    basis: 'Number of jobs, 1-month net change, seasonally adjusted',
    unit: 'jobs',
    adjustment: 'SA',
  },
  {
    feed: 'unemployment',
    metric: 'unemployment-rate',
    label: 'US unemployment rate',
    seriesId: 'LNS14000000',
    view: '',
    basis: 'In percent, seasonally adjusted',
    unit: 'percent',
    adjustment: 'SA',
  },
] as const;
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function period(month: string, year: string) {
  const index = months.indexOf(month);
  if (index < 0 || !/^\d{4}$/.test(year) || Number(year) < 1950) throw new Error('Invalid period');
  return year + '-' + String(index + 1).padStart(2, '0');
}
function figure(raw: string, unit: 'jobs' | 'percent') {
  const match =
    /^(unchanged|[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)(%?)(?:\(([pr])\))?\s+(in|since)\s+([A-Z][a-z]{2})\s+(\d{4})$/.exec(
      raw.replace(/\s+/g, ' ').trim(),
    );
  if (
    !match ||
    (unit === 'jobs' && match[2]) ||
    (unit === 'percent' && match[1] !== 'unchanged' && match[2] !== '%')
  )
    throw new Error('Invalid numerical release');
  const value = decimal(
    match[1] === 'unchanged' ? '0' : match[1]!.replace(/,/g, '').replace(/^\+/, ''),
  );
  if (value.abs().gt('100000000') || (unit === 'jobs' && !value.isInteger()))
    throw new Error('Invalid numerical bounds');
  return {
    value: serialize(value),
    preliminary: match[3] === 'p',
    revision: match[3] === 'r' ? ('revised' as const) : ('not-indicated' as const),
    connector: match[4],
    period: period(match[5]!, match[6]!),
  };
}
// Intentionally accepts only the inspected BLS Latest Numbers paragraph grammar.
// Structural changes/duplicate series fail closed rather than guessing from prose.
export async function parseEconomic(
  xml: string,
  kind: EconomicFeed,
  now: Date,
  fixture: boolean,
): Promise<EconomicRelease[]> {
  if (Buffer.byteLength(xml) > 262144 || /<!\s*(DOCTYPE|ENTITY)/i.test(xml))
    throw new Error('Unsafe feed');
  const rawItem = /<item\b[^>]*>([\s\S]*?)<\/item>/i.exec(xml)?.[1];
  if (
    !rawItem ||
    ['title', 'link', 'description', 'pubDate'].some(
      (tag) => [...rawItem.matchAll(new RegExp('<' + tag + '\\b', 'gi'))].length !== 1,
    )
  )
    throw new Error('Ambiguous numerical metadata');
  const feed = await new Parser().parseString(xml);
  if (feed.items.length !== 1) throw new Error('Unexpected numerical feed');
  const item = feed.items[0]!;
  if (
    item.link !== economicFeeds[kind].program ||
    typeof item.content !== 'string' ||
    typeof item.isoDate !== 'string'
  )
    throw new Error('Invalid numerical program');
  const reported = new Date(item.isoDate);
  if (!Number.isFinite(reported.getTime()) || reported > now)
    throw new Error('Invalid feed update date');
  const rows: { series: string; view: string; basis: string; text: string; url: string }[] = [];
  const paragraphs = [...item.content.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)];
  if (paragraphs.length > 100) throw new Error('Numerical feed exceeds bounds');
  for (const paragraph of paragraphs) {
    const spans = [...paragraph[1]!.matchAll(/<span\b([^>]*)>([^<]*)<\/span>/gi)];
    const links = [...paragraph[1]!.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/gi)];
    if (!spans.length && !links.length) continue;
    if (spans.length !== 1 || links.length !== 1) throw new Error('Ambiguous numerical row');
    const basis = /\btitle="([^"]+)"/i.exec(spans[0]![1]!)?.[1];
    const url = new URL(links[0]![1]!.replace(/&amp;/g, '&'));
    if (
      !basis ||
      url.origin !== 'https://data.bls.gov' ||
      url.pathname !== '/pdq/SurveyOutputServlet' ||
      url.username ||
      url.password
    )
      throw new Error('Invalid numerical provenance');
    rows.push({
      series: url.searchParams.get('series_id') ?? '',
      view: url.searchParams.get('output_view') ?? '',
      basis,
      text: spans[0]![2]!,
      url: url.href,
    });
  }
  const unique = (series: string, view: string) => {
    const selected = rows.filter((r) => r.series === series && r.view === view);
    if (selected.length !== 1) throw new Error('Missing or duplicate numerical series');
    return selected[0]!;
  };
  let currentPeriod: string | undefined;
  if (kind === 'cpi') {
    const anchor = unique('CUUR0000SA0', 'pct_1mth');
    if (anchor.basis !== '1-month percent change, not seasonally adjusted')
      throw new Error('Invalid CPI period basis');
    const parsed = figure(anchor.text, 'percent');
    if (parsed.connector !== 'in') throw new Error('Invalid CPI period');
    currentPeriod = parsed.period;
  }
  return definitions
    .filter((d) => d.feed === kind)
    .map((d) => {
      const row = unique(d.seriesId, d.view);
      if (row.basis !== d.basis) throw new Error('Changed numerical basis');
      const parsed = figure(row.text, d.unit);
      const yearly = d.metric === 'cpi-yearly';
      if (parsed.connector !== (yearly ? 'since' : 'in'))
        throw new Error('Changed numerical comparison');
      const reference = yearly ? currentPeriod! : parsed.period;
      if (
        reference > reported.toISOString().slice(0, 7) ||
        (kind === 'cpi' && reference !== currentPeriod)
      )
        throw new Error('Invalid reference period');
      if (
        yearly &&
        parsed.period !== String(Number(reference.slice(0, 4)) - 1) + reference.slice(4)
      )
        throw new Error('Invalid annual comparison');
      if (
        d.metric === 'unemployment-rate' &&
        (decimal(parsed.value).lt('0') || decimal(parsed.value).gt('100'))
      )
        throw new Error('Invalid rate');
      return EconomicRelease.parse({
        metric: d.metric,
        label: d.label,
        country: 'US',
        topic: kind === 'cpi' ? 'inflation' : 'employment',
        value: parsed.value,
        unit: d.unit,
        period: reference,
        comparisonPeriod: yearly ? parsed.period : null,
        seriesId: d.seriesId,
        basis: d.basis,
        adjustment: d.adjustment,
        preliminary: parsed.preliminary,
        revision: parsed.revision,
        reportedAt: reported.toISOString(),
        observedAt: now.toISOString(),
        source: fixture
          ? 'Folio synthetic economic fixtures — not BLS observations'
          : 'U.S. Bureau of Labor Statistics',
        sourceId: economicFeeds[kind].id as NewsSourceId,
        sourceUrl: fixture ? 'https://example.invalid/economic/' + kind : economicFeeds[kind].url,
        dataUrl: fixture ? 'https://example.invalid/economic/' + d.metric : row.url,
        fixture,
      });
    });
}
export function syntheticEconomic(kind: EconomicFeed, now: Date) {
  const periodText = months[now.getUTCMonth()]! + ' ' + now.getUTCFullYear();
  const rows: { seriesId: string; basis: string; text: string; view: string }[] = definitions
    .filter((d) => d.feed === kind)
    .map((d) => ({
      ...d,
      text:
        d.metric === 'cpi-yearly'
          ? '+2.5% since ' + months[now.getUTCMonth()]! + ' ' + (now.getUTCFullYear() - 1)
          : (d.unit === 'jobs'
              ? '+12,345(p)'
              : d.metric === 'unemployment-rate'
                ? '4.1%'
                : '+0.2%') +
            ' in ' +
            periodText,
    }));
  if (kind === 'cpi')
    rows.push({
      ...definitions[0],
      seriesId: 'CUUR0000SA0',
      basis: '1-month percent change, not seasonally adjusted',
      text: '+0.1% in ' + periodText,
    });
  const html = rows
    .map(
      (d) =>
        `<p><span title="${d.basis}">${d.text}</span><a href="https://data.bls.gov/pdq/SurveyOutputServlet?series_id=${d.seriesId}&amp;output_view=${d.view}">Data</a></p>`,
    )
    .join('');
  return `<rss version="2.0"><channel><title>Explicit synthetic economic fixtures</title><item><title>Numerical fixture</title><link>${economicFeeds[kind].program}</link><pubDate>${now.toUTCString()}</pubDate><description><![CDATA[${html}]]></description></item></channel></rss>`;
}
