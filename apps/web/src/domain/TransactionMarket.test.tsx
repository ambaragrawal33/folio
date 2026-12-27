// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { tradingDateFromUtc } from './TransactionMarket';
it('suggests the actual exchange day from UTC without overriding an explicit trading date or doing financial math', () => {
  expect(tradingDateFromUtc('2026-01-05T20:00', 'NSE')).toBe('2026-01-06');
  expect(tradingDateFromUtc('2026-01-05T02:00', 'US')).toBe('2026-01-04');
  expect(tradingDateFromUtc('2026-07-05T04:00', 'US')).toBe('2026-07-05');
  expect(tradingDateFromUtc('2026-01-05T20:00', 'CRYPTO')).toBe('2026-01-05');
  expect(tradingDateFromUtc('', 'NSE')).toBe('');
});
