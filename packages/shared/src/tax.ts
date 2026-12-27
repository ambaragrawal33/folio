import { z } from 'zod';
import { FinancialString, OutputDecimal, Instrument, TradingDate } from './domain.ts';

const Amount = FinancialString.max(40);
const Signed = OutputDecimal.max(40);
const Reference = z.string().trim().min(3).max(240);
export const TaxCategory = z.enum([
  'equity-stt',
  'listed-other',
  'debt-fund',
  'foreign',
  'vda',
  'unsupported',
]);
export const TaxClassification = z.strictObject({
  instrumentId: z.string().min(1).max(100),
  category: TaxCategory,
  reference: Reference,
  saleFx: z
    .strictObject({
      rate: Amount.refine((v) => /[1-9]/.test(v)),
      date: TradingDate,
      reference: Reference,
    })
    .optional(),
});
export const TaxAnnotation = z.strictObject({
  transactionId: z.string().regex(/^[a-f\d]{24}$/i),
  amountInr: Amount.optional(),
  deductibleFeesInr: Amount.optional(),
  splitKind: z.enum(['stock-split', 'bonus']).optional(),
  reference: Reference,
});
export const TaxProfile = z
  .strictObject({
    year: z.literal(2026),
    regime: z.enum(['new', 'old']),
    age: z.enum(['under60', '60to79', '80plus']),
    residentCapitalInvestor: z.literal(true),
    completeIncomeDeclared: z.literal(true),
    otherIncome: Amount,
    eligibleDeductions: Amount,
    paidTaxCredits: Amount,
    outside: z.strictObject({
      st20: Signed,
      stSlab: Signed,
      ltEligible: Signed,
      ltOther: Signed,
      vda: Amount,
    }),
    shortLossBroughtForward: Amount,
    longLossBroughtForward: Amount,
    classifications: z.array(TaxClassification).max(200),
    annotations: z.array(TaxAnnotation).max(2000),
  })
  .superRefine((p, ctx) => {
    for (const [items, key, path] of [
      [p.classifications, 'instrumentId', 'classifications'],
      [p.annotations, 'transactionId', 'annotations'],
    ] as const) {
      const ids = items.map((x) =>
        key === 'instrumentId'
          ? (x as z.infer<typeof TaxClassification>).instrumentId
          : (x as z.infer<typeof TaxAnnotation>).transactionId,
      );
      if (new Set(ids).size !== ids.length)
        ctx.addIssue({
          code: 'custom',
          path: [path],
          message: 'Use one entry for each asset or transaction.',
        });
    }
  });
export type TaxProfile = z.infer<typeof TaxProfile>;
export const SaveTaxProfile = z.strictObject({
  expectedVersion: z.number().int().nonnegative(),
  profile: TaxProfile,
});
export const TaxProfileState = z.strictObject({
  version: z.number().int().nonnegative(),
  profile: TaxProfile.nullable(),
});
export const TaxQuery = z.strictObject({
  year: z.coerce.number().int().pipe(z.literal(2026)).default(2026),
});
export const TaxTotals = z.strictObject({
  ordinaryIncome: OutputDecimal,
  st20: OutputDecimal,
  stSlab: OutputDecimal,
  ltEligible: OutputDecimal,
  ltOther: OutputDecimal,
  vda: OutputDecimal,
  shortLossUnused: OutputDecimal,
  longLossUnused: OutputDecimal,
  exemptBasicUsed: OutputDecimal,
  eligibleAllowanceUsed: OutputDecimal,
  totalIncome: OutputDecimal,
  slabTax: OutputDecimal,
  specialTax: OutputDecimal,
  rebate: OutputDecimal,
  incomeTax: OutputDecimal,
  cess: OutputDecimal.nullable(),
  total: OutputDecimal.nullable(),
  credits: OutputDecimal,
  balance: OutputDecimal.nullable(),
  reason: z.string().nullable(),
});
export const TaxGainRow = z.strictObject({
  id: z.string(),
  portfolioId: z.string(),
  portfolioName: z.string(),
  instrumentId: z.string(),
  symbol: z.string(),
  acquisitionId: z.string(),
  acquiredDate: TradingDate,
  date: TradingDate,
  quantity: OutputDecimal,
  term: z.enum(['short', 'long', 'vda', 'unknown']),
  bucket: z.enum(['st20', 'stSlab', 'ltEligible', 'ltOther', 'vda']).nullable(),
  proceeds: OutputDecimal.nullable(),
  cost: OutputDecimal.nullable(),
  fees: OutputDecimal.nullable(),
  gain: OutputDecimal.nullable(),
  indicativeRate: z.string(),
  reason: z.string().nullable(),
  source: z.string(),
  asOf: z.string().nullable(),
  freshness: z.enum(['fresh', 'stale', 'missing', 'recorded']),
  fixture: z.boolean(),
});
export type TaxGainRow = z.infer<typeof TaxGainRow>;
export const TaxWorkspace = z.strictObject({
  year: z.literal(2026),
  checkedAt: z.iso.datetime(),
  rulesVersion: z.string(),
  profile: TaxProfileState,
  portfolioCount: z.number().int(),
  complete: z.boolean(),
  reasons: z.array(z.string()),
  realized: z.array(TaxGainRow).max(10000),
  lots: z.array(TaxGainRow).max(5000),
  realizedTotals: TaxTotals.nullable(),
  sellTodayTotals: TaxTotals.nullable(),
  incrementalSellTax: OutputDecimal.nullable(),
  instruments: z.array(Instrument).max(200),
  inputs: z
    .array(
      z.strictObject({
        id: z.string(),
        instrumentId: z.string(),
        type: z.enum(['BUY', 'SELL', 'DIVIDEND', 'SPLIT']),
        date: TradingDate,
        currency: z.string(),
        gross: OutputDecimal,
        fees: OutputDecimal,
        voided: z.boolean(),
      }),
    )
    .max(5000),
});
export type TaxWorkspace = z.infer<typeof TaxWorkspace>;
export const TAX_RULES_VERSION = 'IN-2026-27.FA2026.2026-10-27';
export const TAX_SOURCES = [
  {
    label: 'Income-tax Act 2025 · amended Finance Act 2026',
    url: 'https://www.incometaxindia.gov.in/documents/d/guest/income_tax_act_2025_as_amended_by_fa_act_2026-pdf',
  },
  {
    label: 'Finance Act 2026 · rates, surcharge and cess',
    url: 'https://www.incometaxindia.gov.in/documents/d/guest/finance-act-2026-pdf-1',
  },
  {
    label: 'Income Tax Department · computation guide',
    url: 'https://www.incometaxindia.gov.in/w/tax-rates-and-computation',
  },
  {
    label: 'Income Tax Department · TDS rules',
    url: 'https://www.incometaxindia.gov.in/w/tds-rates-1',
  },
] as const;
export const taxContracts = [
  { method: 'get', path: '/api/v1/tax', request: TaxQuery, response: TaxWorkspace },
  {
    method: 'put',
    path: '/api/v1/tax/profile',
    request: SaveTaxProfile,
    response: TaxProfileState,
  },
] as const;
