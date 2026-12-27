import { z } from 'zod';
import { OutputDecimal } from './domain.ts';

export const PortfolioObservation = z.strictObject({
  observedAt: z.iso.datetime(),
  marketAsOf: z.iso.datetime().nullable(),
  revision: z.number().int().nonnegative(),
  value: OutputDecimal.nullable(),
  knownValue: OutputDecimal,
  status: z.enum(['empty', 'fresh', 'stale', 'partial']),
  valued: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
  fixture: z.boolean(),
  sources: z.array(z.string().max(160)).max(16),
  gapBefore: z.boolean().default(false),
});
export type PortfolioObservation = z.infer<typeof PortfolioObservation>;
export const PortfolioHistory = z.strictObject({
  portfolioId: z.string(),
  currency: z.string(),
  points: z.array(PortfolioObservation).max(400),
  retainedCount: z.number().int().nonnegative(),
  startedAt: z.iso.datetime().nullable(),
});
export const portfolioHistoryContracts = [
  {
    method: 'get',
    path: '/api/v1/portfolios/{portfolioId}/value-history',
    request: z.strictObject({}),
    response: PortfolioHistory,
  },
  {
    method: 'post',
    path: '/api/v1/portfolios/{portfolioId}/value-history',
    request: z.strictObject({}),
    response: PortfolioHistory,
  },
] as const;
