import { expect, it } from 'vitest';
import { indiaTransactionDate, TransactionInput } from '../src/index.ts';
it('anchors every asset to India midnight and preserves the actual exchange day for FX', () => {
  expect(indiaTransactionDate('2026-10-27', 'NSE')).toEqual({
    indiaDate: '2026-10-27',
    effectiveAt: '2026-10-26T18:30:00.000Z',
    tradingDate: '2026-10-27',
  });
  for (const exchange of ['US', 'CRYPTO'] as const)
    expect(indiaTransactionDate('2026-10-27', exchange)).toEqual({
      indiaDate: '2026-10-27',
      effectiveAt: '2026-10-26T18:30:00.000Z',
      tradingDate: '2026-10-26',
    });
  expect(indiaTransactionDate('2026-02-30', 'BSE')).toBeNull();
  expect(indiaTransactionDate('not a date', 'US')).toBeNull();
  expect(indiaTransactionDate('2024-02-29', 'US')?.indiaDate).toBe('2024-02-29');
});
it('retains legacy exact-instant requests and validates optional India dates strictly', () => {
  const input = {
    instrumentId: 'TCS:NSE',
    type: 'BUY',
    quantity: '1',
    price: '2',
    fees: '0',
    effectiveAt: '2026-10-26T18:30:00.000Z',
    tradingDate: '2026-10-27',
  };
  expect(TransactionInput.safeParse(input).success).toBe(true);
  expect(TransactionInput.safeParse({ ...input, indiaDate: '2026-02-30' }).success).toBe(false);
  expect(TransactionInput.parse({ ...input, indiaDate: '2026-10-27' }).indiaDate).toBe(
    '2026-10-27',
  );
});
