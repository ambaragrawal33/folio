import { it, expect } from 'vitest';
import { displayValuation, inverseDisplayFx } from '../src/services/financial/display.ts';
import { valuePortfolio } from '../src/services/financial/valuation.ts';
import type { Instrument, Position, Quote, CurrentFx } from '@folio/shared';
const instrument: Instrument = {
  id: 'TEST:NSE',
  symbol: 'TEST',
  name: 'Test equity',
  exchange: 'NSE',
  currency: 'INR',
  assetClass: 'equity',
  sector: 'Unknown',
  provider: 'yahoo',
  providerId: 'TEST.NS',
  metadataSource: 'Explicit unit-test identity',
};
const position: Position = {
  instrumentId: instrument.id,
  currency: 'INR',
  baseCurrency: 'INR',
  quantity: '2',
  localCost: '201',
  baseCost: '201',
  averageCost: '100.5',
  realizedLocal: '3',
  realizedBase: '3',
  dividendLocal: '2',
  dividendBase: '2',
  lots: [],
};
const fx: CurrentFx = {
  rate: '1',
  rateDate: '2026-10-26',
  source: 'identity',
  reference: 'INR/INR',
  asOf: '2026-10-26T00:00:00.000Z',
  status: 'fresh',
};
const quote: Quote = {
  instrumentId: instrument.id,
  currency: 'INR',
  price: '120',
  referencePrice: '118',
  referencePeriod: 'previous-close',
  source: 'Explicit unit-test observation',
  asOf: '2026-10-26T10:00:00.000Z',
  status: 'fresh',
  fixture: true,
};
const valuation = () => valuePortfolio([position], [instrument], [quote], { INR: fx }, 'INR');
it('converts presentation amounts exactly without changing accounting, ratios, weights or provenance', () => {
  const inverse = inverseDisplayFx(
    { ...fx, rate: '80', source: 'Frankfurter/ECB', reference: 'USD/INR' },
    'INR',
    'USD',
  );
  expect(inverse).toMatchObject({
    rate: '0.0125',
    rateDate: '2026-10-26',
    source: 'Frankfurter/ECB',
  });
  expect(inverse?.reference).toContain('inverse USD/INR at 80');
  expect(inverseDisplayFx({ ...fx, rate: '3' }, 'INR', 'USD')?.rate).toBe('0.333333333333333333');
  expect(inverseDisplayFx({ ...fx, rate: '6' }, 'INR', 'USD')?.rate).toBe('0.166666666666666667');
  expect(inverseDisplayFx({ ...fx, rate: '1' + '0'.repeat(90) }, 'INR', 'USD')).toBeNull();
  expect(inverseDisplayFx({ ...fx, rate: '0.' + '0'.repeat(98) + '1' }, 'INR', 'USD')).toBeNull();
  expect(inverseDisplayFx({ ...fx, rate: '0' }, 'INR', 'USD')).toBeNull();
  expect(inverseDisplayFx(undefined, 'INR', 'USD')).toBeNull();
  const v = valuation(),
    before = structuredClone(v);
  const d = displayValuation(v, 'USD', {
    ...fx,
    rate: '0.012',
    source: 'Frankfurter/ECB',
    reference: 'INR/USD',
  });
  expect(d.totals).toEqual({
    totalValue: '2.88',
    knownValuedSubtotal: '2.88',
    totalBaseCost: '2.412',
    unrealizedBase: '0.468',
    realizedBase: '0.036',
    dividendBase: '0.024',
    movementBase: '0.048',
  });
  expect(d.holdings[0]).toMatchObject({
    baseValue: '2.88',
    baseCost: '2.412',
    unrealizedBase: '0.468',
    priceContribution: '0.468',
    fxContribution: '0',
  });
  expect(d.allocation?.every((a) => a.baseValue === '2.88')).toBe(true);
  expect(v).toEqual(before);
  expect(d).toMatchObject({
    currency: 'USD',
    accountingCurrency: 'INR',
    reason: null,
    fx: { rateDate: '2026-10-26', source: 'Frankfurter/ECB' },
  });
  expect(displayValuation(v, 'INR', fx).totals.totalValue).toBe('240');
});
it('keeps missing inputs unavailable and explicit while retaining known costs under a stale reference rate', () => {
  const v = valuePortfolio([position], [instrument], [], { INR: fx }, 'INR');
  const d = displayValuation(v, 'USD', { ...fx, rate: '0.012', status: 'stale' });
  expect(d.totals.totalValue).toBeNull();
  expect(d.holdings[0]?.baseValue).toBeNull();
  expect(d.holdings[0]?.baseCost).toBe('2.412');
  expect(d.allocation).toBeNull();
  expect(d.reason).toContain('stale');
  for (const candidate of [
    undefined,
    { ...fx, rate: '0' },
    { ...fx, rate: '-2' },
    { ...fx, rate: 'NaN' },
  ]) {
    const missing = displayValuation(valuation(), 'USD', candidate);
    expect(Object.values(missing.totals).every((v) => v === null)).toBe(true);
    expect(missing.fx).toBeNull();
    expect(missing.reason).toContain('unavailable');
  }
});
