// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { formatMoney, formatDecimal } from '@folio/shared';
import { PriceChart } from './PriceChart';
vi.mock('./client', () => ({
  useFinancialDisplay: () => ({
    price: (p: string | null, c: string) =>
      p === null ? '—' : c + ' ' + formatDecimal(p, 10, 'indian', true),
    money: formatMoney,
  }),
}));
afterEach(cleanup);
const points = [
  { date: '2026-01-01', price: '1.0000000001' },
  { date: '2026-02-01', price: '2' },
  { date: '2026-02-02', price: '3' },
];
it('plots only actual observations, exposes exact prices, and supports keyboard-compatible inspection', () => {
  render(<PriceChart points={points} currency="INR" />);
  expect(screen.getByRole('img').getAttribute('aria-label')).toContain('2026-01-01 to 2026-02-02');
  const scrubber = screen.getByRole('slider');
  fireEvent.change(scrubber, { target: { value: '0' } });
  expect(scrubber.getAttribute('aria-valuetext')).toBe('2026-01-01 · INR 1.0000000001');
  fireEvent.click(screen.getByRole('button', { name: '1W' }));
  expect(screen.getByRole('img').getAttribute('aria-label')).toContain('2026-02-01');
  expect(screen.getByRole('button', { name: '1W' }).getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByRole('button', { name: 'All' }));
  expect(screen.getByRole('img').getAttribute('aria-label')).toContain('2026-01-01');
  expect(screen.getByText('View exact observed prices')).toBeTruthy();
});
it('labels synthetic series, handles one point without drawing fictional data, and handles no points', () => {
  const view = render(<PriceChart points={[points[0]!]} currency="INR" fixture />);
  expect(screen.getByText('Synthetic test series · INR')).toBeTruthy();
  expect((screen.getByRole('slider') as HTMLInputElement).disabled).toBe(true);
  view.rerender(<PriceChart points={[]} currency="INR" />);
  expect(screen.getByText('No price observations available.')).toBeTruthy();
  expect(screen.queryByRole('img')).toBeNull();
});
