import { Decimal } from 'decimal.js';
const D = Decimal.clone({ precision: 100, rounding: Decimal.ROUND_HALF_EVEN });
type NumberFormat = 'indian' | 'international';
function value(input: string) {
  if (!/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(input) || input.length > 256)
    throw new Error('A plain decimal string is required.');
  return new D(input);
}
// Progress is a display ratio over the complete server valuation. Never substitute a partial subtotal.
export function goalProgress(total: string | null, target: string) {
  if (total === null || !value(target).isPositive() || value(target).isZero()) return null;
  const goal = value(target),
    balance = value(total),
    fraction = balance.div(goal);
  return {
    ratio: fraction.toFixed(),
    fill: D.min(100, D.max(0, fraction.times(100))).toFixed(3),
    remaining: D.max(0, goal.minus(balance)).toFixed(),
    reached: balance.gte(goal),
  };
}
export function formatDecimal(
  input: string | null,
  places = 2,
  format: NumberFormat = 'indian',
  trim = false,
): string {
  if (input === null) return '—';
  if (!Number.isInteger(places) || places < 0 || places > 18)
    throw new Error('Unsupported display precision.');
  const rounded = value(input).toDecimalPlaces(places);
  const fixed = rounded.abs().toFixed(places);
  const [whole = '', fractional = ''] = fixed.split('.');
  const integer =
    format === 'international'
      ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
      : whole.length <= 3
        ? whole
        : whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + whole.slice(-3);
  const fraction = trim ? fractional.replace(/0+$/, '') : fractional;
  return (
    (rounded.isNegative() && !rounded.isZero() ? '-' : '') +
    integer +
    (fraction ? '.' + fraction : '')
  );
}
export function formatMoney(
  input: string | null,
  currency = 'INR',
  format: NumberFormat = 'indian',
) {
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error('Unsupported currency.');
  if (input === null) return '—';
  const display = formatDecimal(input, 2, format);
  return (
    (display.startsWith('-') ? '-' : '') +
    (currency === 'INR' ? '₹' : currency + ' ') +
    display.replace(/^-/, '')
  );
}
export function formatPercent(input: string | null, format: NumberFormat = 'indian') {
  return input === null ? '—' : formatDecimal(value(input).times(100).toFixed(), 2, format) + '%';
}
export function financialTone(input: string | null): 'positive' | 'negative' | 'neutral' {
  if (input === null) return 'neutral';
  const decimal = value(input);
  return decimal.isZero() ? 'neutral' : decimal.isNegative() ? 'negative' : 'positive';
}
// Decimal-only visual coordinates. Never used for valuation or historical portfolio metrics.
export function valueAxis(low: string, high: string) {
  const bottom = value(low),
    top = value(high);
  if (top.eq(bottom)) return [{ y: 90, label: bottom.toFixed() }];
  return [0, 1, 2, 3, 4].map((n) => ({
    y: n * 45,
    label: top.minus(top.minus(bottom).times(n).div(4)).toFixed(),
  }));
}
export function pricePlot(prices: readonly string[]) {
  if (!prices.length || prices.length > 400) throw new Error('Unsupported price-series size.');
  const values = prices.map(value),
    low = D.min(...values),
    high = D.max(...values);
  const range = high.minus(low);
  return {
    low: low.toFixed(),
    high: high.toFixed(),
    points: values
      .map(
        (v, i) =>
          new D(i)
            .times(640)
            .div(Math.max(1, values.length - 1))
            .toFixed(3) +
          ',' +
          (range.isZero()
            ? new D(90)
            : new D(180).minus(v.minus(low).div(range).times(180))
          ).toFixed(3),
      )
      .join(' '),
  };
}
// SVG geometry only, never a new allocation/valuation authority. No renormalization.
export function allocationPlot(weights: readonly string[]) {
  let offset = new D(0);
  return weights.map((weight) => {
    const ratio = value(weight);
    if (ratio.isNegative() || ratio.greaterThan(1)) throw new Error('Invalid allocation weight.');
    const length = ratio.times(100);
    const segment = { length: length.toFixed(8), offset: offset.negated().toFixed(8) };
    offset = offset.plus(length);
    if (offset.greaterThan('100.000001')) throw new Error('Invalid allocation total.');
    return segment;
  });
}
