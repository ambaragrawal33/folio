import { create } from 'zustand';
export const displayCurrencies = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF'] as const;
export type DisplayCurrency = (typeof displayCurrencies)[number];
type View = { portfolioId: string; currency: DisplayCurrency };
const empty: View = { portfolioId: '', currency: 'INR' };
function read(userId: string): View {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('folio-view:' + userId) ?? 'null');
    if (
      saved &&
      typeof saved === 'object' &&
      'portfolioId' in saved &&
      'currency' in saved &&
      typeof saved.portfolioId === 'string' &&
      displayCurrencies.some((c) => c === saved.currency)
    )
      return { portfolioId: saved.portfolioId, currency: saved.currency as DisplayCurrency };
  } catch {
    /* Storage is optional; no credentials or financial values are stored. */
  }
  return empty;
}
export const usePortfolioView = create<{
  users: Record<string, View>;
  update: (userId: string, value: Partial<View>) => void;
}>((set) => ({
  users: {},
  update: (userId, value) =>
    set((state) => {
      const next = { ...(state.users[userId] ?? read(userId)), ...value };
      try {
        localStorage.setItem('folio-view:' + userId, JSON.stringify(next));
      } catch {
        /* Optional. */
      }
      return { users: { ...state.users, [userId]: next } };
    }),
}));
export function storedPortfolioView(userId: string) {
  return usePortfolioView.getState().users[userId] ?? read(userId);
}
