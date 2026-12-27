import { PortfolioDisplay, CurrentFx } from '@folio/shared';
import type { Valuation } from '@folio/shared';
import type { z } from 'zod';
import { decimal, serialize } from './decimal.ts';
export function inverseDisplayFx(candidate: unknown, accountingCurrency: string, currency: string) {
  const parsed = CurrentFx.safeParse(candidate);
  if (!parsed.success || !decimal(parsed.data.rate).greaterThan(0)) return null;
  const inverse = CurrentFx.safeParse({
    ...parsed.data,
    rate: serialize(decimal('1').div(parsed.data.rate).toDecimalPlaces(18)),
    reference:
      `${accountingCurrency}/${currency}; inverse ${currency}/${accountingCurrency} at ${parsed.data.rate}; HALF_EVEN 18dp; ${parsed.data.reference}`.slice(
        0,
        240,
      ),
  });
  return inverse.success ? inverse.data : null;
}
// Presentation only: all accounting amounts/returns in the original valuation remain untouched.
export function displayValuation(
  v: Valuation,
  currency: PortfolioDisplay['currency'],
  candidate: unknown,
): PortfolioDisplay {
  const parsed = CurrentFx.safeParse(candidate);
  const fx = parsed.success && decimal(parsed.data.rate).greaterThan(0) ? parsed.data : null;
  const convert = (value: string | null) =>
    value === null || !fx ? null : serialize(decimal(value).mul(fx.rate));
  const totals = {
    totalValue: convert(v.totalValue),
    knownValuedSubtotal: convert(v.knownValuedSubtotal),
    totalBaseCost: convert(v.totalBaseCost),
    unrealizedBase: convert(v.unrealizedBase),
    realizedBase: convert(v.realizedBase),
    dividendBase: convert(v.dividendBase),
    movementBase: convert(v.movementBase),
  };
  return PortfolioDisplay.parse({
    currency,
    accountingCurrency: v.baseCurrency,
    fx,
    reason: !fx
      ? 'Display FX unavailable. Accounting values are unchanged.'
      : fx.status === 'stale'
        ? 'Display FX is stale.'
        : null,
    totals,
    holdings: v.holdings.map((h) => ({
      instrumentId: h.instrumentId,
      baseValue: convert(h.baseValue),
      baseCost: convert(h.baseCost),
      unrealizedBase: convert(h.unrealizedBase),
      realizedBase: convert(h.realizedBase),
      dividendBase: convert(h.dividendBase),
      movementBase: convert(h.movementBase),
      priceContribution: convert(h.priceContribution),
      fxContribution: convert(h.fxContribution),
    })),
    allocation:
      v.allocation?.map((a) => ({
        dimension: a.dimension,
        label: a.label,
        baseValue: convert(a.baseValue),
      })) ?? null,
  });
}
export type DisplayFx = z.infer<typeof CurrentFx>;
