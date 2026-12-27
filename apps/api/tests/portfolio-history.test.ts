import { it, expect } from 'vitest';
import { PortfolioObservation } from '@folio/shared';
import { historyView, retainedObservations } from '../src/services/portfolio-history.ts';
const now = new Date('2026-10-30T12:00:00Z');
const point = PortfolioObservation.parse({
  observedAt: now.toISOString(),
  marketAsOf: null,
  revision: 1,
  value: '100.123456789',
  knownValue: '100.123456789',
  status: 'fresh',
  valued: 1,
  total: 1,
  fixture: false,
  sources: ['verified test source'],
});
it('retains precise observed values only, enforces time/storage bounds and rejects malformed data', () => {
  expect(
    retainedObservations(
      [
        { ...point, observedAt: '2026-01-01T00:00:00Z' },
        point,
        { ...point, observedAt: '2027-01-01T00:00:00Z' },
      ],
      now,
    ),
  ).toEqual([point]);
  expect(() => retainedObservations([{ ...point, value: 123 }], now)).toThrow();
  expect(historyView('owned', 'INR', [], now).startedAt).toBeNull();
  expect(historyView('owned', 'INR', [point], now).points[0]?.value).toBe('100.123456789');
});
it('bounds sampled response, retains first/last readings and never connects across omitted missing data', () => {
  const points = Array.from({ length: 4500 }, (_, i) => ({
    ...point,
    observedAt: new Date(now.getTime() - (4499 - i) * 1000).toISOString(),
  }));
  points[1010] = { ...points[1010]!, value: null, status: 'partial' };
  const result = historyView('owned', 'INR', points, now);
  expect(result.retainedCount).toBe(4000);
  expect(result.points).toHaveLength(400);
  expect(result.points[0]?.observedAt).toBe(points[500]?.observedAt);
  expect(result.points.at(-1)?.observedAt).toBe(now.toISOString());
  expect(result.points.some((p) => p.value === null || p.gapBefore)).toBe(true);
});

it('keeps oversized multi-byte provenance below the Mongo document size boundary', () => {
  const bulky = {
    ...point,
    sources: Array.from({ length: 16 }, () => String.fromCodePoint(0x1f4ca).repeat(80)),
  };
  const stored = retainedObservations(
    Array.from({ length: 2000 }, () => bulky),
    now,
  );
  expect(stored.length).toBeGreaterThan(0);
  expect(stored.length).toBeLessThan(2000);
  expect(Buffer.byteLength(JSON.stringify(stored), 'utf8')).toBeLessThan(9 * 1024 * 1024);
});
