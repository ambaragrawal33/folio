import { expect, it } from 'vitest';
import { TaxProfile } from '@folio/shared';
import { estimateIndiaTax, slabTax, isLongTerm } from '../src/services/financial/india-tax.ts';
import type { TaxIncome } from '../src/services/financial/india-tax.ts';
export const profile = (overrides: Partial<TaxProfile> = {}): TaxProfile =>
  TaxProfile.parse({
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
    ...overrides,
  });
const income = (changes: Partial<TaxIncome> = {}): TaxIncome => ({
  st20: '0',
  stSlab: '0',
  ltEligible: '0',
  ltOther: '0',
  vda: '0',
  dividends: '0',
  ...changes,
});
it('calculates progressive new/old age slabs with exact arithmetic', () => {
  expect(slabTax('2400000', 'new', 'under60').toFixed()).toBe('300000');
  expect(slabTax('2500000', 'new', '80plus').toFixed()).toBe('330000');
  expect(slabTax('1000000', 'old', 'under60').toFixed()).toBe('112500');
  expect(slabTax('1000000', 'old', '60to79').toFixed()).toBe('110000');
  expect(slabTax('1000000', 'old', '80plus').toFixed()).toBe('100000');
  expect(slabTax('300000', 'old', '80plus').toFixed()).toBe('0');
  expect(() => slabTax('-1', 'new', 'under60')).toThrow();
});
it('applies resident rebate, marginal rebate and cess, excluding special income from new rebate', () => {
  expect(estimateIndiaTax(profile({ otherIncome: '1200000' }), income()).total).toBe('0');
  const marginal = estimateIndiaTax(profile({ otherIncome: '1210000' }), income());
  expect(marginal.rebate).toBe('51500');
  expect(marginal.total).toBe('10400');
  const special = estimateIndiaTax(profile({ otherIncome: '1000000' }), income({ vda: '100000' }));
  expect(special.total).toBe('31200');
  expect(special.rebate).toBe('40000');
  const old = estimateIndiaTax(profile({ regime: 'old', otherIncome: '400000' }), income());
  expect(old.total).toBe('0');
  expect(
    estimateIndiaTax(
      profile({ otherIncome: '2000000', eligibleDeductions: '100000', paidTaxCredits: '10000' }),
      income(),
    ).balance,
  ).toBe('177200');
});
it('uses annual eligible allowance once, unused basic exemption once and never against VDA', () => {
  const result = estimateIndiaTax(
    profile({ otherIncome: '800000' }),
    income({ st20: '100000', ltEligible: '200000', ltOther: '10000' }),
  );
  expect(result.eligibleAllowanceUsed).toBe('125000');
  expect(result.specialTax).toBe('30625');
  expect(result.total).toBe('31850');
  const basic = estimateIndiaTax(
    profile(),
    income({ st20: '100000', ltOther: '100000', ltEligible: '300000', vda: '10000' }),
  );
  expect(basic.exemptBasicUsed).toBe('400000');
  expect(basic.specialTax).toBe('3000');
  expect(basic.total).toBe('3120');
  expect(
    estimateIndiaTax(
      profile({ regime: 'old', otherIncome: '500000' }),
      income({ ltEligible: '200000' }),
    ).rebate,
  ).toBe('0');
});
it('sets capital losses off lawfully and keeps VDA isolated', () => {
  const r = estimateIndiaTax(
    profile({
      otherIncome: '1400000',
      shortLossBroughtForward: '100',
      longLossBroughtForward: '50',
    }),
    income({ st20: '-200', stSlab: '100', ltOther: '100', ltEligible: '100', vda: '500' }),
  );
  expect(r.stSlab).toBe('0');
  expect(r.ltOther).toBe('0');
  expect(r.ltEligible).toBe('0');
  expect(r.shortLossUnused).toBe('50');
  expect(r.longLossUnused).toBe('0');
  expect(r.vda).toBe('500');
  expect(estimateIndiaTax(profile(), income({ ltOther: '-100' })).longLossUnused).toBe('100');
  expect(estimateIndiaTax(profile(), income({ ltEligible: '-50' })).longLossUnused).toBe('50');
});
it('withholds high-income surcharge totals and rejects invalid deductions/negative VDA', () => {
  const high = estimateIndiaTax(profile({ otherIncome: '5000001' }), income());
  expect(high.total).toBeNull();
  expect(high.cess).toBeNull();
  expect(high.balance).toBeNull();
  expect(high.reason).toContain('Surcharge');
  expect(() => estimateIndiaTax(profile({ eligibleDeductions: '1' }), income())).toThrow();
  expect(() => estimateIndiaTax(profile(), income({ vda: '-1' }))).toThrow();
});
it('uses calendar anniversaries, strict more-than boundaries and leap-year dates', () => {
  expect(isLongTerm('2025-10-27', '2026-10-27', 12)).toBe(false);
  expect(isLongTerm('2025-10-27', '2026-10-28', 12)).toBe(true);
  expect(isLongTerm('2024-02-29', '2025-02-28', 12)).toBe(false);
  expect(isLongTerm('2024-02-29', '2025-03-01', 12)).toBe(true);
  expect(isLongTerm('2024-10-27', '2026-10-28', 24)).toBe(true);
});
