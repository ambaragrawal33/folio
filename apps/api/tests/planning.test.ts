import { expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { goalProgress, Plan, Quote } from '@folio/shared';
import { applyCrossings } from '../src/services/planning.ts';
const at = (h: number) => new Date(Date.UTC(2026, 4, 1, h));
it('uses exact decimal thresholds, skips stale and out of order quotes and deduplicates once and recurring alerts', () => {
  const plan = Plan.parse({
    version: 1,
    goals: [],
    watchlist: [],
    notifications: [],
    alerts: ['once', 'recurring'].map((mode) => ({
      id: randomUUID(),
      direction: 'above',
      mode,
      currency: 'INR',
      instrumentId: 'TCS:NSE',
      target: '10.000000000001',
      matched: null,
      createdAt: at(1).toISOString(),
      lastAt: null,
      firedAt: null,
    })),
  });
  function tick(hour: number, up: boolean, status = 'fresh') {
    return applyCrossings(
      plan,
      [
        Quote.parse({
          instrumentId: 'TCS:NSE',
          currency: 'INR',
          price: up ? '10.000000000002' : '10.000000000001',
          status,
          asOf: at(hour).toISOString(),
          fixture: true,
          source: 'test',
          referencePrice: null,
          referencePeriod: 'previous-close',
        }),
      ],
      at(60),
    );
  }
  expect(tick(0, false)).toBe(false);
  tick(1, true);
  expect(plan.notifications).toHaveLength(0);
  tick(2, false);
  tick(3, true, 'stale');
  expect(plan.notifications).toHaveLength(0);
  tick(4, true);
  tick(4, true);
  tick(3, false);
  tick(5, true);
  expect(plan.notifications).toHaveLength(2);
  tick(6, false);
  tick(7, true);
  expect(plan.notifications).toHaveLength(2);
  tick(28, false);
  tick(29, true);
  expect(plan.notifications).toHaveLength(3);
  expect(plan.notifications[0]).toMatchObject({ mode: 'recurring', fixture: true, read: false });
});
it('does not report partial progress and caps only the bar', () => {
  expect(goalProgress(null, '200')).toBeNull();
  expect(goalProgress('100.01', '200')).toMatchObject({
    remaining: '99.99',
    ratio: '0.50005',
    reached: false,
  });
  expect(goalProgress('250', '200')).toMatchObject({
    fill: '100.000',
    ratio: '1.25',
    reached: true,
    remaining: '0',
  });
});
