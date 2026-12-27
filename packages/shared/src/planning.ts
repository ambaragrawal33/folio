import { z } from 'zod';
import { Instrument, Quote, PortfolioName, Currency, PositiveFinancialString } from './domain.ts';

const asset = Instrument.shape.id;
const id = z.uuid();
const amount = PositiveFinancialString.pipe(z.string().regex(/^\d{1,16}(?:\.\d{1,12})?$/));
const goal = z.strictObject({
  id,
  portfolioId: z.string().regex(/^[0-9a-f]{24}$/),
  name: PortfolioName,
  target: PositiveFinancialString.pipe(z.string().regex(/^\d{1,16}(?:\.\d{1,2})?$/)),
  due: z.iso.date(),
});
const alert = z.strictObject({
  id,
  instrumentId: asset,
  target: amount,
  currency: Currency,
  direction: z.enum(['above', 'below']),
  mode: z.enum(['once', 'recurring']),
});
const notice = alert.extend({ firedAt: z.iso.datetime(), read: z.boolean(), fixture: z.boolean() });
export const Plan = z.strictObject({
  version: z.int().nonnegative(),
  watchlist: z.array(asset).max(50),
  goals: z.array(goal).max(30),
  alerts: z
    .array(
      alert.extend({
        createdAt: z.iso.datetime(),
        lastAt: z.iso.datetime().nullable(),
        matched: z.boolean().nullable(),
        firedAt: z.iso.datetime().nullable(),
      }),
    )
    .max(25),
  notifications: z.array(notice).max(100),
});
export type Plan = z.infer<typeof Plan>;
export const PlanChange = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('watch'), instrumentId: asset, save: z.boolean() }),
  z.strictObject({ action: z.literal('goal'), goal }),
  z.strictObject({ action: z.literal('removeGoal'), id }),
  z.strictObject({ action: z.literal('alert'), alert }),
  z.strictObject({ action: z.literal('removeAlert'), id }),
  z.strictObject({ action: z.literal('read'), id, firedAt: z.iso.datetime() }),
  z.strictObject({ action: z.literal('readAll') }),
]);
export const UpdatePlan = z.strictObject({ version: z.int().nonnegative(), change: PlanChange });
export type UpdatePlan = z.infer<typeof UpdatePlan>;
export const PlanPrices = z.strictObject({
  checkedAt: z.iso.datetime(),
  items: z.array(z.strictObject({ instrument: Instrument, quote: Quote.nullable() })).max(75),
});
const empty = z.strictObject({});
export const planningContracts = [
  { method: 'get', path: '/api/v1/planning', request: empty, response: Plan },
  { method: 'patch', path: '/api/v1/planning', request: UpdatePlan, response: Plan },
  { method: 'get', path: '/api/v1/planning/prices', request: empty, response: PlanPrices },
  { method: 'post', path: '/api/v1/planning/check', request: empty, response: Plan },
] as const;
