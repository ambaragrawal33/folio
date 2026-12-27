import { expect, it } from 'vitest';
import { SaveTaxProfile, TaxProfile } from '../src/tax.ts';
const base = {
  year: 2026,
  regime: 'new',
  age: 'under60',
  residentCapitalInvestor: true,
  completeIncomeDeclared: true,
  otherIncome: '0',
  eligibleDeductions: '0',
  paidTaxCredits: '0',
  outside: { st20: '0', stSlab: '0', ltEligible: '0', ltOther: '0', vda: '0' },
  shortLossBroughtForward: '0',
  longLossBroughtForward: '0',
  classifications: [],
  annotations: [],
};
it('rejects unknown fields, unsupported years, negatives and absent investor declarations', () => {
  expect(TaxProfile.safeParse(base).success).toBe(true);
  for (const change of [
    { year: 2025 },
    { residentCapitalInvestor: false },
    { otherIncome: '-1' },
    { paidTaxCredits: '1e10' },
    { userId: 'untrusted' },
  ])
    expect(TaxProfile.safeParse({ ...base, ...change }).success).toBe(false);
  expect(SaveTaxProfile.safeParse({ expectedVersion: -1, profile: base }).success).toBe(false);
});
it('rejects duplicate annotations/classifications and unsourced/zero conversion rates', () => {
  const c = {
    instrumentId: 'BTC:CRYPTO',
    category: 'vda',
    reference: 'User-confirmed crypto classification',
  };
  expect(TaxProfile.safeParse({ ...base, classifications: [c, c] }).success).toBe(false);
  const a = {
    transactionId: '000000000000000000000001',
    amountInr: '100',
    reference: 'Verified tax basis',
  };
  expect(TaxProfile.safeParse({ ...base, annotations: [a, a] }).success).toBe(false);
  expect(
    TaxProfile.safeParse({
      ...base,
      classifications: [
        { ...c, saleFx: { rate: '0', date: '2026-10-01', reference: 'Manual tax FX' } },
      ],
    }).success,
  ).toBe(false);
  expect(
    TaxProfile.safeParse({ ...base, classifications: [{ ...c, reference: '' }] }).success,
  ).toBe(false);
});
