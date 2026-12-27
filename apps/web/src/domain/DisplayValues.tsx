import { useQuery } from '@tanstack/react-query';
import { PortfolioDisplay } from '@folio/shared';
import type { DisplayTotals, DisplayHolding } from '@folio/shared';
import type { z } from 'zod';
import { api } from '../auth/client';
import { useActivePortfolio, useDisplayCurrency, useFinancialDisplay } from './client';
export function useDisplayValues() {
  const portfolio = useActivePortfolio(),
    currency = useDisplayCurrency(),
    f = useFinancialDisplay();
  const converted = Boolean(portfolio && currency !== portfolio.baseCurrency);
  const query = useQuery({
    queryKey: ['domain', 'display', portfolio?.id, currency],
    queryFn: ({ signal }) =>
      api(
        '/portfolios/' + portfolio!.id + '/display?currency=' + currency,
        PortfolioDisplay,
        undefined,
        'GET',
        true,
        {},
        signal,
      ),
    enabled: Boolean(portfolio) && converted,
    retry: false,
    staleTime: 60000,
    refetchOnWindowFocus: false,
  });
  return {
    currency,
    converted,
    query,
    total: (key: keyof z.infer<typeof DisplayTotals>, original: string | null) =>
      f.money(converted ? (query.data?.totals[key] ?? null) : original, currency),
    holding: (
      id: string,
      key: Exclude<keyof z.infer<typeof DisplayHolding>, 'instrumentId'>,
      original: string | null,
    ) =>
      f.money(
        converted
          ? (query.data?.holdings.find((h) => h.instrumentId === id)?.[key] ?? null)
          : original,
        currency,
      ),
    allocation: (dimension: string, label: string, original: string) =>
      f.money(
        converted
          ? (query.data?.allocation?.find((a) => a.dimension === dimension && a.label === label)
              ?.baseValue ?? null)
          : original,
        currency,
      ),
  };
}
export function DisplayCurrencyNotice() {
  const d = useDisplayValues();
  if (!d.converted) return null;
  const fx = d.query.data?.fx;
  return (
    <details className="ui-details display-currency-notice">
      <summary>
        {d.currency} display
        {d.query.isPending
          ? ' · Loading FX…'
          : !fx
            ? ' · FX unavailable'
            : fx.status === 'stale'
              ? ' · Stale FX'
              : ''}
      </summary>
      <div className="ui-details-content">
        <p>
          Display conversion only. Ledger, cost-based returns and historical accounting remain{' '}
          {d.query.data?.accountingCurrency ?? 'in the portfolio base currency'}.
        </p>
        {fx ? (
          <>
            <p>
              Rate {fx.rate} · {fx.rateDate} · {fx.source}
            </p>
            <p>{fx.reference}</p>
          </>
        ) : (
          <p role="status">Conversion unavailable. No rate has been substituted.</p>
        )}
        <button type="button" className="auth-link" onClick={() => void d.query.refetch()}>
          Retry FX
        </button>
      </div>
    </details>
  );
}
