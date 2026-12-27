import { z } from 'zod';
import { CurrentFx, OutputDecimal, Quote, Valuation } from './domain.ts';
export const DisplayCurrency = z.enum(['INR', 'USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF']);
export const DisplayQuery = z.strictObject({ currency: DisplayCurrency.default('INR') });
const amount = OutputDecimal.nullable();
export const DisplayTotals = z.strictObject({
  totalValue: amount,
  knownValuedSubtotal: amount,
  totalBaseCost: amount,
  unrealizedBase: amount,
  realizedBase: amount,
  dividendBase: amount,
  movementBase: amount,
});
export const DisplayHolding = z.strictObject({
  instrumentId: z.string(),
  baseValue: amount,
  baseCost: amount,
  unrealizedBase: amount,
  realizedBase: amount,
  dividendBase: amount,
  movementBase: amount,
  priceContribution: amount,
  fxContribution: amount,
});
export const PortfolioDisplay = z.strictObject({
  currency: DisplayCurrency,
  accountingCurrency: z.string(),
  fx: CurrentFx.nullable(),
  reason: z.string().nullable(),
  totals: DisplayTotals,
  holdings: z.array(DisplayHolding),
  allocation: z
    .array(z.strictObject({ dimension: z.string(), label: z.string(), baseValue: amount }))
    .nullable(),
});
export type PortfolioDisplay = z.infer<typeof PortfolioDisplay>;
export const LiveQuery = DisplayQuery.extend({ instruments: z.string().max(500).default('') });
export const LiveSnapshot = z.strictObject({
  portfolioId: z.string(),
  revision: z.number().int().nonnegative(),
  generatedAt: z.iso.datetime(),
  valuation: Valuation,
  display: PortfolioDisplay,
  quotes: z.array(Quote).max(30),
  providers: z.array(
    z.strictObject({
      provider: z.enum(['upstox', 'coinbase']),
      status: z.enum(['connecting', 'live', 'reconnecting', 'unavailable', 'idle']),
      reason: z.string().nullable(),
    }),
  ),
});
export type LiveSnapshot = z.infer<typeof LiveSnapshot>;
export const portfolioLiveContracts = [
  {
    method: 'get',
    path: '/api/v1/portfolios/{portfolioId}/display',
    request: DisplayQuery,
    response: PortfolioDisplay,
  },
  {
    method: 'get',
    path: '/api/v1/portfolios/{portfolioId}/live',
    request: LiveQuery,
    response: LiveSnapshot,
    stream: true,
  },
] as const;
