import { describe, expect, it } from 'vitest';
import { NewsQuery, EconomicQuery } from '@folio/shared';
import { classify } from '../src/news/classification.ts';
import { parseEconomic, syntheticEconomic } from '../src/news/economic.ts';
const now = new Date('2026-10-12T10:00:00Z');
const row = (series: string, view: string, basis: string, text: string) =>
  `<p><span title="${basis}" class="data">${text}</span><a href="https://data.bls.gov/pdq/SurveyOutputServlet?series_id=${series}&amp;output_view=${view}">Historical Data</a></p>`;
const feed = (html: string, program = 'ces', date = now.toUTCString()) =>
  `<rss version="2.0"><channel><title>Independent test fixture</title><item><title>Data</title><link>https://www.bls.gov/${program}/</link><pubDate>${date}</pubDate><description><![CDATA[${html}]]></description></item></channel></rss>`;
const payroll = (value: string) =>
  feed(
    row(
      'CES0000000001',
      'net_1mth',
      'Number of jobs, 1-month net change, seasonally adjusted',
      value,
    ),
  );
describe('country/topic classification and strict filters', () => {
  it('does not use publisher nationality, instrument domicile or common names as country facts', () => {
    expect(classify('Federal Reserve announcement', null).countries).toEqual(['unknown']);
    expect(classify('Apple Inc. update', null, undefined, ['equity'])).toMatchObject({
      countries: ['unknown'],
      topics: ['stocks'],
    });
    expect(classify('Georgia and Turkey update', null).countries).toEqual(['unknown']);
  });
  it('matches explicit multiple markets and distinct topics conservatively', () => {
    expect(classify('India and United States inflation and payroll report', null)).toMatchObject({
      countries: ['IN', 'US'],
      topics: ['employment', 'inflation'],
    });
    expect(classify('U.S. bond yields and crypto market', null)).toMatchObject({
      countries: ['US'],
      topics: ['bonds', 'crypto'],
    });
    expect(classify('Bond family job well done', null).topics).toEqual(['uncategorized']);
    expect(classify('Interest-rate decision', null).topics).toEqual(['monetary-policy']);
  });
  it('uses verified national release scope without claiming a publisher text label', () => {
    expect(classify('Consumer Price Index release', null, 'inflation')).toMatchObject({
      countries: ['US'],
      topics: ['inflation'],
    });
    expect(classify('Release', null, 'employment').classification).toContain(
      'national BLS program',
    );
    expect(classify('Network update', null, undefined, ['crypto']).topics).toEqual(['crypto']);
  });
  it('caps, validates and rejects duplicate, unknown, array and nested query values', () => {
    expect(NewsQuery.parse({ countries: 'IN,US', topics: 'inflation,employment' })).toMatchObject({
      countries: 'IN,US',
    });
    for (const input of [
      { countries: 'US,US' },
      { topics: 'unknown' },
      { countries: ['US'] },
      { countries: { US: true } },
      { topics: 'stocks,'.repeat(50) },
      { portfolioId: '' },
      { ownerId: 'x' },
      { source: 'bls-cpi-data' },
    ])
      expect(NewsQuery.safeParse(input).success).toBe(false);
    expect(EconomicQuery.safeParse({ portfolioId: 'other' }).success).toBe(false);
  });
});
describe('direct official numerical release parsing — independent declared values', () => {
  it.each(['+29,000(p) in Sep 2026', '-29,000(r) in Sep 2026', 'unchanged in Sep 2026'])(
    'preserves exact signed jobs and explicit flags: %s',
    async (text) => {
      const [r] = await parseEconomic(payroll(text), 'payroll', now, false);
      expect(r?.value).toBe(text.startsWith('+') ? '29000' : text.startsWith('-') ? '-29000' : '0');
      expect(r?.period).toBe('2026-09');
      expect(r?.unit).toBe('jobs');
      expect(r?.preliminary).toBe(text.includes('(p)'));
      expect(r?.revision).toBe(text.includes('(r)') ? 'revised' : 'not-indicated');
      expect(r?.source).toBe('U.S. Bureau of Labor Statistics');
      expect(r?.reportedAt).toBe(now.toISOString());
      expect(r?.observedAt).toBe(now.toISOString());
    },
  );
  it('distinguishes all-items monthly SA from annual NSA and verifies the comparison period', async () => {
    const xml = feed(
      row(
        'CUUR0000SA0',
        'pct_1mth',
        '1-month percent change, not seasonally adjusted',
        '+0.3% in Aug 2026',
      ) +
        row(
          'CUSR0000SA0',
          'pct_1mth',
          '1-month percent change, seasonally adjusted',
          '+0.4% in Aug 2026',
        ) +
        row(
          'CUUR0000SA0',
          'pct_12mths',
          '12-month percent change, not seasonally adjusted',
          '+3.4% since Aug 2025',
        ) +
        row(
          'CUSR0000SA0L1E',
          'pct_1mth',
          '1-month percent change, seasonally adjusted',
          '+9.9% in Aug 2026',
        ),
      'cpi',
    );
    const values = await parseEconomic(xml, 'cpi', now, false);
    expect(
      values.map((r) => [r.metric, r.value, r.period, r.comparisonPeriod, r.adjustment]),
    ).toEqual([
      ['cpi-monthly', '0.4', '2026-08', null, 'SA'],
      ['cpi-yearly', '3.4', '2026-08', '2025-08', 'NSA'],
    ]);
    await expect(
      parseEconomic(xml.replace('since Aug 2025', 'since Jul 2025'), 'cpi', now, false),
    ).rejects.toThrow();
  });
  it('accepts exact decimal precision without binary conversion and rejects annual unemployment substitution', async () => {
    const html =
      row(
        'LNS14000000',
        '',
        'In percent, seasonally adjusted',
        '4.200000000000000001% in Sep 2026',
      ) + row('LNU04000000', '', 'Annual Averages, not seasonally adjusted', '9.9% for 2025');
    const [value] = await parseEconomic(feed(html, 'cps'), 'unemployment', now, false);
    expect(value?.value).toBe('4.200000000000000001');
    await expect(
      parseEconomic(
        feed(html.replace('LNS14000000', 'LNU04000000'), 'cps'),
        'unemployment',
        now,
        false,
      ),
    ).rejects.toThrow();
  });
  it.each([
    'unknown in Sep 2026',
    '29,00 in Sep 2026',
    '1.5 in Sep 2026',
    '3% in Sep 2026',
    '+1 in Xxx 2026',
    '+1 in Jan 2027',
    '+1 since Sep 2026',
    '1e6 in Sep 2026',
    '100000001 in Sep 2026',
  ])('rejects unavailable/malformed/inconsistent values: %s', async (text) => {
    await expect(parseEconomic(payroll(text), 'payroll', now, false)).rejects.toThrow();
  });
  it('rejects missing/duplicate fields, changed basis/program, unsafe XML/link and future dates', async () => {
    const valid = payroll('+1 in Sep 2026');
    for (const bad of [
      valid.replace('seasonally adjusted', 'not seasonally adjusted'),
      valid.replace('/ces/', '/cpi/'),
      valid.replace('data.bls.gov', 'evil.test'),
      valid.replace('CES0000000001', 'CES0000000002'),
      valid.replace('</description>', '</description><description>x</description>'),
      valid.replace('</item>', '</item><item/>'),
      '<!DOCTYPE rss><rss/>',
      'x'.repeat(262145),
      valid.replace(now.toUTCString(), new Date(now.getTime() + 60000).toUTCString()),
    ])
      await expect(parseEconomic(bad, 'payroll', now, false)).rejects.toThrow();
    const html = row(
      'CES0000000001',
      'net_1mth',
      'Number of jobs, 1-month net change, seasonally adjusted',
      '+1 in Sep 2026',
    );
    await expect(parseEconomic(feed(html + html), 'payroll', now, false)).rejects.toThrow();
  });
  it('rejects negative/out-of-range unemployment and misplaced percent units', async () => {
    for (const text of ['-1% in Sep 2026', '101% in Sep 2026', '4.2 in Sep 2026'])
      await expect(
        parseEconomic(
          feed(row('LNS14000000', '', 'In percent, seasonally adjusted', text), 'cps'),
          'unemployment',
          now,
          false,
        ),
      ).rejects.toThrow();
  });
  it('labels isolated synthetic data and never uses official URLs as fixture provenance', async () => {
    for (const kind of ['cpi', 'payroll', 'unemployment'] as const) {
      const values = await parseEconomic(syntheticEconomic(kind, now), kind, now, true);
      expect(
        values.every(
          (r) =>
            r.fixture &&
            r.source.includes('synthetic') &&
            r.sourceUrl.includes('example.invalid') &&
            r.dataUrl.includes('example.invalid'),
        ),
      ).toBe(true);
    }
  });
});
