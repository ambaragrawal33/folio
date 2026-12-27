import type { TaxProfile } from '@folio/shared';
import { decimal, serialize, FinancialError } from './decimal.ts';
import type { Money } from './decimal.ts';

export type TaxBucket = 'st20' | 'stSlab' | 'ltEligible' | 'ltOther' | 'vda';
export interface TaxIncome {
  st20: string;
  stSlab: string;
  ltEligible: string;
  ltOther: string;
  vda: string;
  dividends: string;
}
const zero = () => decimal('0');
const max0 = (v: Money) => (v.isNegative() ? zero() : v);
const min = (a: Money, b: Money) => (a.lessThan(b) ? a : b);

export function incomeSlabs(regime: TaxProfile['regime'], age: TaxProfile['age']) {
  return regime === 'new'
    ? ([
        ['400000', '0'],
        ['800000', '0.05'],
        ['1200000', '0.1'],
        ['1600000', '0.15'],
        ['2000000', '0.2'],
        ['2400000', '0.25'],
        [null, '0.3'],
      ] as const)
    : ([
        [age === '80plus' ? '500000' : age === '60to79' ? '300000' : '250000', '0'],
        ['500000', '0.05'],
        ['1000000', '0.2'],
        [null, '0.3'],
      ] as const);
}
export function slabTax(income: string, regime: TaxProfile['regime'], age: TaxProfile['age']) {
  let from = zero(),
    result = zero();
  const amount = decimal(income);
  if (amount.isNegative()) throw new FinancialError('TAX_INPUT', 'Income must be non-negative.');
  for (const [top, rate] of incomeSlabs(regime, age)) {
    const to = top === null ? amount : min(amount, decimal(top));
    if (to.greaterThan(from)) result = result.plus(to.minus(from).times(rate));
    if (top === null || amount.lessThanOrEqualTo(top)) break;
    from = decimal(top);
  }
  return result;
}

/** Effective only for TY 2026–27. All amounts INR Decimal strings. Not a return calculator.
 * Explicit lawful set-off order: LT losses -> other LT, eligible LT; ST losses ->
 * slab ST, 20% ST, other LT, eligible LT. Not represented as optimal tax planning. */
export function estimateIndiaTax(profile: TaxProfile, income: TaxIncome) {
  if (decimal(profile.eligibleDeductions).greaterThan(profile.otherIncome))
    throw new FinancialError(
      'TAX_DEDUCTIONS',
      'Eligible deductions cannot exceed the declared other income.',
    );
  const net = {
    st20: decimal(income.st20).plus(profile.outside.st20),
    stSlab: decimal(income.stSlab).plus(profile.outside.stSlab),
    ltEligible: decimal(income.ltEligible).plus(profile.outside.ltEligible),
    ltOther: decimal(income.ltOther).plus(profile.outside.ltOther),
  };
  let shortLoss = decimal(profile.shortLossBroughtForward),
    longLoss = decimal(profile.longLossBroughtForward);
  for (const bucket of ['st20', 'stSlab', 'ltEligible', 'ltOther'] as const) {
    if (net[bucket].isNegative()) {
      if (bucket.startsWith('st')) shortLoss = shortLoss.minus(net[bucket]);
      else longLoss = longLoss.minus(net[bucket]);
      net[bucket] = zero();
    }
  }
  for (const bucket of ['ltOther', 'ltEligible'] as const) {
    const used = min(longLoss, net[bucket]);
    net[bucket] = net[bucket].minus(used);
    longLoss = longLoss.minus(used);
  }
  for (const bucket of ['stSlab', 'st20', 'ltOther', 'ltEligible'] as const) {
    const used = min(shortLoss, net[bucket]);
    net[bucket] = net[bucket].minus(used);
    shortLoss = shortLoss.minus(used);
  }
  const ordinary = decimal(profile.otherIncome)
    .minus(profile.eligibleDeductions)
    .plus(income.dividends)
    .plus(net.stSlab);
  const vda = decimal(income.vda).plus(profile.outside.vda);
  if (ordinary.isNegative() || vda.isNegative())
    throw new FinancialError('TAX_INPUT', 'Invalid taxable income.');
  const totalIncome = ordinary.plus(net.st20).plus(net.ltOther).plus(net.ltEligible).plus(vda);
  const exemption = decimal(incomeSlabs(profile.regime, profile.age)[0][0]!);
  let unusedBasic = max0(exemption.minus(ordinary));
  const basicStart = unusedBasic;
  const taxable = { ...net };
  // VDA never receives unused basic exemption or any capital loss offset.
  for (const bucket of ['st20', 'ltOther', 'ltEligible'] as const) {
    const used = min(unusedBasic, taxable[bucket]);
    taxable[bucket] = taxable[bucket].minus(used);
    unusedBasic = unusedBasic.minus(used);
  }
  const allowance = min(taxable.ltEligible, decimal('125000'));
  taxable.ltEligible = taxable.ltEligible.minus(allowance);
  const normalTax = slabTax(serialize(ordinary), profile.regime, profile.age);
  const eligibleTax = taxable.ltEligible.times('0.125');
  const otherSpecial = taxable.st20
    .times('0.2')
    .plus(taxable.ltOther.times('0.125'))
    .plus(vda.times('0.3'));
  const specialTax = eligibleTax.plus(otherSpecial),
    beforeRebate = normalTax.plus(specialTax);
  let rebate = zero();
  if (profile.regime === 'new') {
    if (totalIncome.lessThanOrEqualTo('1200000')) rebate = min(normalTax, decimal('60000'));
    else rebate = min(normalTax, max0(beforeRebate.minus(totalIncome.minus('1200000'))));
  } else if (totalIncome.lessThanOrEqualTo('500000')) {
    // Section 198(6) excludes the eligible LTCG tax from the old-regime rebate.
    rebate = min(normalTax.plus(otherSpecial), decimal('12500'));
  }
  const incomeTax = beforeRebate.minus(rebate);
  // Surcharge/marginal-relief require a separate high-income computation. Never
  // publish a falsely complete payable amount outside this verified boundary.
  const reason = totalIncome.greaterThan('5000000')
    ? 'Income exceeds ₹50 lakh. Surcharge and marginal-relief review is required; final tax is unavailable.'
    : null;
  const cess = reason ? null : incomeTax.times('0.04');
  const total = cess ? incomeTax.plus(cess) : null;
  return {
    ordinaryIncome: serialize(ordinary),
    ...(Object.fromEntries(Object.entries(net).map(([k, v]) => [k, serialize(v)])) as Record<
      keyof typeof net,
      string
    >),
    vda: serialize(vda),
    shortLossUnused: serialize(shortLoss),
    longLossUnused: serialize(longLoss),
    exemptBasicUsed: serialize(basicStart.minus(unusedBasic)),
    eligibleAllowanceUsed: serialize(allowance),
    totalIncome: serialize(totalIncome),
    slabTax: serialize(normalTax),
    specialTax: serialize(specialTax),
    rebate: serialize(rebate),
    incomeTax: serialize(incomeTax),
    cess: cess ? serialize(cess) : null,
    total: total ? serialize(total) : null,
    credits: profile.paidTaxCredits,
    balance: total ? serialize(total.minus(profile.paidTaxCredits)) : null,
    reason,
  };
}

/** Calendar-month holding boundary, not a floating point / 365-day approximation. */
export function isLongTerm(acquired: string, sold: string, months: number) {
  const d = new Date(acquired + 'T12:00:00.000Z');
  const targetMonth = d.getUTCMonth() + months,
    year = d.getUTCFullYear() + Math.floor(targetMonth / 12),
    month = targetMonth % 12;
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const anniversary = new Date(Date.UTC(year, month, Math.min(last, d.getUTCDate())))
    .toISOString()
    .slice(0, 10);
  return sold > anniversary;
}
