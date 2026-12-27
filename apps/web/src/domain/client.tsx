import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Portfolio, Valuation, formatMoney, formatPercent, formatDecimal } from '@folio/shared';
import { api, useAccess } from '../auth/client';
import { useSession } from '../auth/session';
import { usePortfolioView, storedPortfolioView } from './portfolio-view';
export function useActivePortfolio() {
  const session = useSession();
  const portfolios = usePortfolios();
  const userId = session.data?.user.id ?? '';
  const selected = usePortfolioView((s) => s.users[userId]?.portfolioId);
  const id = selected ?? storedPortfolioView(userId).portfolioId;
  return portfolios.data?.portfolios.find((p) => p.id === id) ?? portfolios.data?.portfolios[0];
}
export function useDisplayCurrency() {
  const id = useSession().data?.user.id ?? '';
  return usePortfolioView((s) => s.users[id]?.currency) ?? storedPortfolioView(id).currency;
}
export function usePortfolios() {
  const session = useSession();
  const authenticated = useAccess((s) => s.status === 'authenticated');
  return useQuery({
    queryKey: ['domain', session.data?.user.id, 'portfolios'],
    queryFn: () => api('/portfolios', z.strictObject({ portfolios: z.array(Portfolio) })),
    enabled: authenticated && Boolean(session.data),
    retry: false,
  });
}
export function useValuation(id?: string) {
  return useQuery({
    queryKey: ['domain', 'valuation', id],
    queryFn: () => api('/portfolios/' + id + '/valuation', Valuation),
    enabled: Boolean(id),
    retry: false,
    staleTime: 60000,
  });
}
export function useFinancialDisplay() {
  const user = useSession().data?.user;
  const format = user?.preferences.numberFormat ?? 'indian';
  return {
    money: (v: string | null, currency = 'INR') => formatMoney(v, currency, format),
    percent: (v: string | null) => formatPercent(v, format),
    percentagePoints: (v: string | null) =>
      v === null ? '—' : formatPercent(v, format).replace('%', ' percentage points'),
    quantity: (v: string | null) => formatDecimal(v, 18, format, true),
    price: (v: string | null, currency: string) =>
      v === null ? '—' : currency + ' ' + formatDecimal(v, 10, format, true),
    date: (v: string) =>
      new Intl.DateTimeFormat('en-GB', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: user?.timezone ?? 'Asia/Kolkata',
      }).format(new Date(v)),
  };
}
