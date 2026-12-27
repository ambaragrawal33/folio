import type { MarketMetrics } from '@folio/shared';
import { useFinancialDisplay } from './client';

export function MarketStatistics({
  metrics,
  currency,
}: {
  metrics: MarketMetrics;
  currency: string;
}) {
  const f = useFinancialDisplay();
  const rolling = metrics.period === 'rolling-24h';
  return (
    <dl className="market-metrics" aria-label="Market statistics">
      {(
        [
          [rolling ? '24h open' : 'Open', 'open', true],
          [rolling ? '24h high' : 'Day high', 'high', true],
          [rolling ? '24h low' : 'Day low', 'low', true],
          ['Previous close', 'previousClose', true],
          [rolling ? '24h volume' : 'Volume', 'volume', false],
          ['Average price', 'averagePrice', true],
          ['52-week high', 'yearHigh', true],
          ['52-week low', 'yearLow', true],
          ['Bid', 'bid', true],
          ['Ask', 'ask', true],
          ['Buy quantity', 'buyQuantity', false],
          ['Sell quantity', 'sellQuantity', false],
          ['Lower circuit', 'lowerCircuit', true],
          ['Upper circuit', 'upperCircuit', true],
          ['P/E', 'pe', false],
          ['P/B', 'pb', false],
        ] as const
      )
        .filter(([, key]) => metrics[key] !== null)
        .map(([label, key, price]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd className="type-numeric">
              {price ? f.price(metrics[key], currency) : f.quantity(metrics[key]!)}
            </dd>
          </div>
        ))}
    </dl>
  );
}
