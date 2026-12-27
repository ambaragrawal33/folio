import { expect, it } from 'vitest';
import { TaxProfile } from '@folio/shared';
import type { DomainExport, Instrument, Quote } from '@folio/shared';
import type { z } from 'zod';
import { taxWorkspace } from '../src/services/tax-workspace.ts';
import type { EconomicRecord } from '../src/services/financial/ledger.ts';
import { replayLedger } from '../src/services/financial/ledger.ts';
const now = new Date('2026-10-27T08:00:00.000Z');
it('fails closed for sell-today rules outside the verified tax year', () => {
  const w = taxWorkspace(
    { portfolios: [], ledger: [], projectionVersion: 1 },
    [],
    [],
    { version: 1, profile: profile() },
    new Date('2027-04-01T08:00:00.000Z'),
    new Map(),
  );
  expect(w.sellTodayTotals).toBeNull();
  expect(w.reasons.join(' ')).toContain('2026–27 only');
});
const i: Instrument = {
  id: 'TCS:NSE',
  symbol: 'TCS',
  name: 'TCS',
  exchange: 'NSE',
  currency: 'INR',
  assetClass: 'equity',
  sector: 'Unknown',
  provider: 'yahoo',
  providerId: 'TCS.NS',
  metadataSource: 'Explicit unit-test canonical fixture',
};
const id = (n: number) => n.toString(16).padStart(24, '0');
const record = (
  n: number,
  type: EconomicRecord['type'],
  changes: Partial<EconomicRecord> = {},
): EconomicRecord =>
  ({
    id: id(n),
    sequence: n,
    instrumentId: i.id,
    effectiveAt: '2026-04-' + String(n).padStart(2, '0') + 'T10:00:00.000Z',
    tradingDate: '2026-04-' + String(n).padStart(2, '0'),
    currency: 'INR',
    baseCurrency: 'INR',
    fx: { rate: '1', rateDate: '2026-04-01', source: 'identity', reference: 'INR/INR' },
    type,
    quantity: '10',
    price: '100',
    fees: '0',
    ...changes,
  }) as EconomicRecord;
const profile = (changes: Partial<TaxProfile> = {}): TaxProfile =>
  TaxProfile.parse({
    year: 2026,
    regime: 'new',
    age: 'under60',
    residentCapitalInvestor: true,
    completeIncomeDeclared: true,
    otherIncome: '1400000',
    eligibleDeductions: '0',
    paidTaxCredits: '0',
    outside: { st20: '0', stSlab: '0', ltEligible: '0', ltOther: '0', vda: '0' },
    shortLossBroughtForward: '0',
    longLossBroughtForward: '0',
    classifications: [
      { instrumentId: i.id, category: 'equity-stt', reference: 'Explicit test STT confirmation' },
    ],
    annotations: [],
    ...changes,
  });
const quote: z.infer<typeof Quote> = {
  instrumentId: i.id,
  currency: 'INR',
  price: '150',
  referencePrice: '149',
  referencePeriod: 'previous-close',
  source: 'Explicit synthetic test quote',
  asOf: now.toISOString(),
  status: 'fresh',
  fixture: true,
};
function workspace(
  records: EconomicRecord[],
  p: TaxProfile | null = profile(),
  quotes: z.infer<typeof Quote>[] = [quote],
  voidId?: string,
) {
  const data: DomainExport = {
    portfolios: [
      {
        id: 'portfolio',
        name: 'Owned',
        baseCurrency: 'INR',
        costBasis: 'FIFO',
        revision: records.length,
        managementVersion: 0,
        currencyLockedAt: null,
      },
    ],
    ledger: records.map((record) => ({
      record,
      nativeCashFlow: '0',
      void:
        record.id === voidId
          ? {
              id: 'void',
              transactionId: record.id,
              reason: 'Explicit test void',
              recordedAt: now.toISOString(),
            }
          : null,
    })),
    projectionVersion: 1,
  };
  return taxWorkspace(
    data,
    [i],
    quotes,
    { version: p ? 1 : 0, profile: p },
    now,
    new Map(records.map((r) => [r.id, 'portfolio'])),
  );
}
it('uses the actual FIFO trace for multiple lots, partial consumption and split-adjusted tax costs', () => {
  const records = [
    record(1, 'BUY'),
    record(2, 'BUY', { price: '200' }),
    record(3, 'SELL', { quantity: '12', price: '300' }),
    record(4, 'SPLIT', { numerator: '2', denominator: '1' }),
    record(5, 'DIVIDEND', { grossAmount: '100', fees: '10' }),
  ];
  const p = profile({
    annotations: [
      { transactionId: id(4), splitKind: 'stock-split', reference: 'Confirmed actual stock split' },
    ],
  });
  const w = workspace(records, p);
  expect(w.realized.map((r) => r.quantity)).toEqual(['10', '2']);
  expect(w.realized.map((r) => r.cost)).toEqual(['1000', '400']);
  expect(w.realized.map((r) => r.gain)).toEqual(['2000', '200']);
  expect(w.lots).toHaveLength(1);
  expect(w.lots[0]?.quantity).toBe('16');
  expect(w.lots[0]?.cost).toBe('1600');
  expect(w.lots[0]?.gain).toBe('800');
  expect(w.realizedTotals?.ordinaryIncome).toBe('1400100');
  expect(replayLedger(records).positions[0]?.baseCost).toBe('1600');
  expect(w.incrementalSellTax).toBe('166.4');
  expect(w.complete).toBe(true);
});
it('retains exact sale consideration across repeating allocation ratios and voids', () => {
  const records = [
    record(1, 'BUY', { quantity: '1', price: '0' }),
    record(2, 'BUY', { quantity: '1', price: '0' }),
    record(3, 'BUY', { quantity: '1', price: '0' }),
    record(4, 'SELL', { quantity: '3', price: '0.1' }),
  ];
  const w = workspace(records);
  expect(w.realizedTotals?.st20).toBe('0.3');
  expect(w.lots).toHaveLength(0);
  const voided = workspace(records, profile(), [quote], id(4));
  expect(voided.realized).toHaveLength(0);
  expect(voided.lots).toHaveLength(3);
});
it('does not infer classifications, bonuses or deductible fees, and preserves incomplete estimates', () => {
  const records = [
    record(1, 'BUY', { fees: '1' }),
    record(2, 'SELL', { quantity: '1', fees: '1', price: '200' }),
  ];
  const unknown = workspace(records, profile({ classifications: [] }));
  expect(unknown.realizedTotals).toBeNull();
  expect(unknown.realized[0]?.reason).toContain('classification');
  const missing = workspace(records);
  expect(missing.realizedTotals).toBeNull();
  expect(missing.realized[0]?.reason).toContain('acquisition');
  const missingSale = workspace(
    records,
    profile({
      annotations: [
        {
          transactionId: id(1),
          amountInr: '1001',
          reference: 'Tax acquisition cost excluding STT',
        },
      ],
    }),
  );
  expect(missingSale.realized[0]?.reason).toContain('deductible');
  const corrected = workspace(
    records,
    profile({
      annotations: [
        {
          transactionId: id(1),
          amountInr: '1001',
          reference: 'Tax acquisition cost excluding STT',
        },
        {
          transactionId: id(2),
          deductibleFeesInr: '0.5',
          reference: 'Actual deductible sale cost excluding STT',
        },
      ],
    }),
  );
  expect(corrected.realized[0]?.gain).toBe('99.4');
  const bonus = workspace([
    record(1, 'BUY'),
    record(2, 'SPLIT', { numerator: '2', denominator: '1' }),
  ]);
  expect(bonus.lots[0]?.reason).toContain('Bonus');
  expect(bonus.sellTodayTotals).toBeNull();
  expect(workspace([], null).complete).toBe(false);
});
it('distinguishes stale/missing/zero quotes, while preserving recorded realized results', () => {
  const records = [record(1, 'BUY'), record(2, 'SELL', { quantity: '1', price: '110' })];
  expect(workspace(records, profile(), []).lots[0]?.freshness).toBe('missing');
  expect(workspace(records, profile(), []).sellTodayTotals).toBeNull();
  expect(workspace(records, profile(), []).realizedTotals).not.toBeNull();
  expect(workspace(records, profile(), [{ ...quote, status: 'stale' }]).lots[0]?.reason).toContain(
    'stale',
  );
  const zero = workspace(records, profile(), [{ ...quote, price: '0' }]);
  expect(zero.lots[0]?.proceeds).toBe('0');
  expect(zero.lots[0]?.gain).toBe('-900');
});
it('requires tax INR values for foreign assets, while using explicit sourced sale FX', () => {
  const records = [
    record(1, 'BUY', {
      currency: 'USD',
      fx: { rate: '83', rateDate: '2026-04-01', source: 'manual', reference: 'Accounting FX only' },
    }),
    record(2, 'SELL', {
      currency: 'USD',
      quantity: '1',
      price: '200',
      fx: { rate: '83', rateDate: '2026-04-01', source: 'manual', reference: 'Accounting FX only' },
    }),
  ];
  const foreign = { ...i, currency: 'USD', exchange: 'US' as const };
  const data: DomainExport = {
    portfolios: [
      {
        id: 'portfolio',
        name: 'Owned',
        baseCurrency: 'INR',
        costBasis: 'FIFO',
        revision: 2,
        currencyLockedAt: null,
        managementVersion: 0,
      },
    ],
    ledger: records.map((record) => ({ record, nativeCashFlow: '0', void: null })),
    projectionVersion: 1,
  };
  const get = (p: TaxProfile) =>
    taxWorkspace(
      data,
      [foreign],
      [{ ...quote, currency: 'USD' }],
      { version: 1, profile: p },
      now,
      new Map(records.map((r) => [r.id, 'portfolio'])),
    );
  const p = profile({
    classifications: [
      { instrumentId: i.id, category: 'foreign', reference: 'Foreign listing confirmed' },
    ],
  });
  expect(get(p).realizedTotals).toBeNull();
  const configured = profile({
    ...p,
    classifications: [
      {
        ...p.classifications[0]!,
        saleFx: {
          rate: '84',
          date: '2026-09-30',
          reference: 'User supplied statutory tax conversion',
        },
      },
    ],
    annotations: [
      { transactionId: id(1), amountInr: '84000', reference: 'Verified INR tax cost, not ECB' },
      { transactionId: id(2), amountInr: '17000', reference: 'Verified INR gross proceeds' },
    ],
  });
  expect(get(configured).realized[0]?.gain).toBe('8600');
  expect(get(configured).lots[0]?.proceeds).toBe('113400');
});
