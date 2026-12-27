import { useId, useState } from 'react';
import { pricePlot } from '@folio/shared';
import { Button, ContentState } from '../design-system/primitives';
import { useFinancialDisplay } from './client';
type Point = { date: string; price: string };
export function PriceChart({
  points,
  currency,
  fixture = false,
}: {
  points: Point[];
  currency: string;
  fixture?: boolean;
}) {
  const f = useFinancialDisplay(),
    id = useId();
  const [days, setDays] = useState(0),
    [selected, setSelected] = useState<number | null>(null);
  if (!points.length) return <ContentState>No price observations available.</ContentState>;
  const lastDate = points.at(-1)!.date;
  const from = new Date(new Date(lastDate + 'T00:00:00Z').getTime() - days * 86400000)
    .toISOString()
    .slice(0, 10);
  const visible = days ? points.filter((p) => p.date >= from) : points;
  const plot = pricePlot(visible.map((p) => p.price));
  const index = Math.max(0, Math.min(selected ?? visible.length - 1, visible.length - 1));
  const point = visible[index]!,
    coordinate = plot.points.split(' ')[index]!.split(',');
  return (
    <div className="price-chart" data-figma="34:85">
      <div className="price-chart-toolbar">
        <p className="type-caption text-secondary">
          {fixture ? 'Synthetic test series' : 'Daily price history'} · {currency}
        </p>
        <div className="portfolio-filters" role="group" aria-label="Price chart range">
          {[
            [7, '1W'],
            [30, '1M'],
            [90, '3M'],
            [365, '1Y'],
            [0, 'All'],
          ].map(([value, label]) => (
            <Button
              key={value}
              size="Compact"
              kind="Tertiary"
              aria-pressed={days === value}
              onClick={() => {
                setDays(value as number);
                setSelected(null);
              }}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
      <div className="price-chart-readout" aria-live="polite">
        <span className="type-numeric">{f.price(point.price, currency)}</span>
        <span className="type-caption text-secondary">{point.date}</span>
      </div>
      <div className="price-chart-plot">
        <p className="type-caption text-secondary">{f.price(plot.high, currency)}</p>
        <svg
          viewBox="-4 -8 648 196"
          role="img"
          aria-label={
            (fixture
              ? 'Synthetic local fixture prices from '
              : 'Observed native closing prices from ') +
            visible[0]!.date +
            ' to ' +
            lastDate +
            '. Exact prices follow.'
          }
          onPointerMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            setSelected(
              Math.round(
                Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) *
                  (visible.length - 1),
              ),
            );
          }}
          onPointerLeave={() => setSelected(null)}
        >
          {[0, 45, 90, 135, 180].map((y) => (
            <line
              key={y}
              x1="0"
              x2="640"
              y1={y}
              y2={y}
              stroke="var(--border-default)"
              strokeWidth="0.5"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <polyline
            points={plot.points}
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={coordinate[0]}
            x2={coordinate[0]}
            y1="0"
            y2="180"
            stroke="var(--text-secondary)"
            strokeDasharray="3 4"
            vectorEffect="non-scaling-stroke"
          />
          <circle cx={coordinate[0]} cy={coordinate[1]} r="3" fill="var(--accent-primary)" />
        </svg>
        <div className="price-chart-axis type-caption text-secondary">
          <span>{visible[0]!.date}</span>
          <span>{lastDate}</span>
        </div>
        <p className="type-caption text-secondary">Low · {f.price(plot.low, currency)}</p>
      </div>
      <label className="price-chart-scrubber type-caption text-secondary" htmlFor={id}>
        Inspect price · arrow keys
        <input
          id={id}
          type="range"
          min="0"
          max={visible.length - 1}
          value={index}
          disabled={visible.length === 1}
          aria-valuetext={point.date + ' · ' + f.price(point.price, currency)}
          onChange={(e) => setSelected(Number(e.target.value))}
        />
      </label>
      <details>
        <summary className="auth-link type-compact">
          View exact {fixture ? 'fixture' : 'observed'} prices
        </summary>
        <table className="portfolio-table">
          <caption className="sr-only">
            Exact native daily prices; not portfolio performance
          </caption>
          <thead>
            <tr>
              <th>Date</th>
              <th>Native close · {currency}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((p) => (
              <tr key={p.date}>
                <td data-label="Date">{p.date}</td>
                <td data-label="Native close">{f.price(p.price, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
