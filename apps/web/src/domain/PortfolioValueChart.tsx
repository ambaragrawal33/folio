import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PortfolioHistory, pricePlot, valueAxis } from '@folio/shared';
import type { PortfolioObservation } from '@folio/shared';
import { api } from '../auth/client';
import { useSession } from '../auth/session';
import { Button, ContentState, DataStatus } from '../design-system/primitives';
import { useActivePortfolio, useFinancialDisplay, useValuation } from './client';
import { RollingNumber } from './RollingNumber';

export function PortfolioValueChart({ selector }: { selector?: ReactNode }) {
  const portfolio = useActivePortfolio(),
    session = useSession(),
    f = useFinancialDisplay();
  const live = useValuation(portfolio?.id),
    id = useId();
  const [days, setDays] = useState(0),
    [selected, setSelected] = useState<number | null>(null);
  const history = useQuery({
    queryKey: ['domain', 'value-history', portfolio?.id, portfolio?.revision],
    queryFn: ({ signal }) =>
      api(
        '/portfolios/' + portfolio!.id + '/value-history',
        PortfolioHistory,
        session.data?.user.demoReadonly ? undefined : {},
        session.data?.user.demoReadonly ? 'GET' : 'POST',
        true,
        {},
        signal,
      ),
    enabled: Boolean(portfolio),
    retry: false,
    staleTime: 30000,
    refetchInterval: 60000,
    refetchIntervalInBackground: false,
  });
  const stored = history.data?.points ?? [];
  const current = live.data;
  // This is an already-valued server reading, never client-side quantity/price arithmetic.
  // Live readings are transient; the authenticated capture endpoint persists bounded samples.
  const latest: PortfolioObservation | null =
    current && (!stored.length || live.dataUpdatedAt > Date.parse(stored.at(-1)!.observedAt))
      ? {
          observedAt: new Date(live.dataUpdatedAt).toISOString(),
          marketAsOf: current.asOf,
          revision: portfolio?.revision ?? 0,
          value: current.complete ? current.totalValue : null,
          knownValue: current.knownValuedSubtotal,
          status: current.status,
          valued: current.coverage.valued,
          total: current.coverage.total,
          fixture: current.holdings.some((h) => h.quote?.fixture),
          sources: [],
          gapBefore: false,
        }
      : null;
  const all = latest ? [...stored, latest].slice(-400) : stored;
  const cutoff = Math.max(Date.now(), Date.parse(all.at(-1)?.observedAt ?? '')) - days * 86400000;
  const points = days ? all.filter((p) => Date.parse(p.observedAt) >= cutoff) : all;
  const index = Math.max(0, Math.min(selected ?? points.length - 1, points.length - 1));
  const point = points[index];
  const valid = points.filter((p) => p.value !== null);
  const plot = valid.length ? pricePlot(valid.map((p) => p.value!)) : null;
  const axis = plot ? valueAxis(plot.low, plot.high) : [];
  const xy = plot?.points.split(' ') ?? [];
  let next = 0;
  const xAt = (i: number) => (points.length === 1 ? 320 : (640 * i) / (points.length - 1));
  const coordinates = points.map((p, i) =>
    p.value === null ? null : { x: xAt(i), y: Number(xy[next++]!.split(',')[1]) },
  );
  const cursor = coordinates[index];
  const paths: { x: number; y: number }[][] = [];
  coordinates.forEach((c, i) => {
    if (!c) return;
    if (
      !i ||
      !coordinates[i - 1] ||
      points[i]!.gapBefore ||
      Date.parse(points[i]!.observedAt) - Date.parse(points[i - 1]!.observedAt) > 3600000
    )
      paths.push([]);
    paths.at(-1)!.push(c);
  });
  const marks = Array.from(
    new Set([0, 1, 2, 3, 4].map((n) => Math.round(((points.length - 1) * n) / 4))),
  );
  const formatter = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: session.data?.user.timezone ?? 'Asia/Kolkata',
  });
  const times = points.map((p) => formatter.format(new Date(p.observedAt)));
  const sameMinute = times[0] === times.at(-1);
  const labels = points.map((p, i) =>
    sameMinute ? times[i] + ':' + p.observedAt.slice(17, 19) : times[i],
  );
  const day = (i: number) => times[i]!.split(',')[0]!;
  const sameDay = points.length && day(0) === day(points.length - 1);
  const lastDay = points.length ? day(points.length - 1) : '';
  const last = points.at(-1);
  const tickLabel = (i: number) =>
    sameDay ? labels[i]!.split(', ').at(-1) : day(i).replace(/ 20\d\d$/, '');
  const ticks = marks.filter(
    (i, k) => i === points.length - 1 || tickLabel(i) !== tickLabel(marks[k + 1]!),
  );
  return (
    <section
      className="portfolio-panel market-price-panel value-panel"
      aria-label="Total portfolio value"
      aria-busy={history.isFetching}
    >
      <div className="price-chart-toolbar">
        <h2>Portfolio value</h2>
        {selector}
        <Button
          size="Compact"
          kind="Tertiary"
          disabled={history.isFetching}
          onClick={() => {
            setSelected(null);
            void live.refetch();
            void history.refetch();
          }}
          aria-label={
            history.isFetching
              ? 'Updating portfolio chart'
              : history.error
                ? 'Retry chart'
                : 'Update chart'
          }
          title={
            history.isFetching
              ? 'Updating portfolio chart'
              : history.error
                ? 'Retry chart'
                : 'Update chart'
          }
        >
          <span aria-hidden="true">↻</span>
        </Button>
      </div>
      {history.isPending ? (
        <ContentState loading>Loading portfolio chart…</ContentState>
      ) : history.error ? (
        <p role="alert" className="text-negative">
          Portfolio chart unavailable. Retry to reconnect.
        </p>
      ) : (
        <>
          <div className="price-chart-toolbar">
            <p className="type-caption text-secondary">Holdings value · {history.data.currency}</p>
            <div className="portfolio-filters" role="group" aria-label="Portfolio chart range">
              {(
                [
                  [1, '1D'],
                  [7, '1W'],
                  [30, '1M'],
                  [0, 'All'],
                ] as const
              ).map(([value, label]) => (
                <Button
                  key={value}
                  kind="Tertiary"
                  size="Compact"
                  aria-pressed={days === value}
                  onClick={() => {
                    setDays(value);
                    setSelected(null);
                  }}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
          {point && (
            <div className="market-quote-heading">
              <div>
                <p className="type-metric">
                  <RollingNumber value={f.money(point.value, history.data.currency)} />
                </p>
                <p className="type-caption text-secondary">{labels[index]}</p>
              </div>
              {point.status === 'empty' ? (
                <span className="type-caption text-secondary">No holdings</span>
              ) : (
                <DataStatus
                  state={
                    point.status === 'fresh'
                      ? 'Fresh'
                      : point.status === 'stale'
                        ? 'Stale'
                        : 'Unavailable'
                  }
                />
              )}
            </div>
          )}
          {plot ? (
            <div className="v-chart">
              <div className="v-plot">
                <svg
                  viewBox="0 0 640 180"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label="Observed total holdings value. Purchases and sales affect value."
                  onPointerMove={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    setSelected(Math.round(((e.clientX - r.left) / r.width) * (points.length - 1)));
                  }}
                  onPointerLeave={() => setSelected(null)}
                >
                  <defs>
                    <linearGradient id={id + '-shade'} x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="currentColor" stopOpacity=".23" />
                      <stop offset="100%" stopColor="currentColor" stopOpacity=".01" />
                    </linearGradient>
                  </defs>
                  {[0, 45, 90, 135, 180].map((y) => (
                    <line
                      key={y}
                      x1="0"
                      x2="640"
                      y1={y}
                      y2={y}
                      stroke="var(--border-default)"
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                  {paths.map((path, k) => {
                    const a = path[0]!,
                      b = path.at(-1)!;
                    if (path.length === 1)
                      return <circle key={k} cx={a.x} cy={a.y} r="2.7" fill="currentColor" />;
                    const line = path.map((c) => c.x + ',' + c.y).join(' ');
                    return (
                      <g key={k}>
                        <polygon
                          points={a.x + ',180 ' + line + ' ' + b.x + ',180'}
                          fill={'url(#' + id + '-shade)'}
                        />
                        <polyline
                          points={line}
                          fill="none"
                          stroke="currentColor"
                          vectorEffect="non-scaling-stroke"
                          strokeWidth="2.2"
                          strokeLinejoin="round"
                        />
                      </g>
                    );
                  })}
                  {cursor && (
                    <g stroke="currentColor" strokeDasharray="4 4" opacity=".7">
                      <line
                        x1={cursor.x}
                        x2={cursor.x}
                        y1="0"
                        y2="180"
                        vectorEffect="non-scaling-stroke"
                      />
                      <line
                        x1="0"
                        x2="640"
                        y1={cursor.y}
                        y2={cursor.y}
                        vectorEffect="non-scaling-stroke"
                      />
                    </g>
                  )}
                </svg>
                {cursor && (
                  <span
                    className="v-dot"
                    style={{ left: cursor.x / 6.4 + '%', top: cursor.y / 1.8 + '%' }}
                  />
                )}
                <div className="v-times" aria-hidden="true">
                  {ticks.map((i, k) => (
                    <span
                      key={i}
                      title={labels[i]}
                      style={{
                        left: xAt(i) / 6.4 + '%',
                        transform:
                          points.length === 1
                            ? 'translateX(-50%)'
                            : i === 0
                              ? 'none'
                              : i === points.length - 1
                                ? 'translateX(-100%)'
                                : 'translateX(-50%)',
                      }}
                      className={k > 0 && k < ticks.length - 1 ? 'v-mid' : ''}
                    >
                      {tickLabel(i)}
                    </span>
                  ))}
                </div>
              </div>
              <div className="v-scale type-caption">
                {axis.map((t) => (
                  <span
                    key={t.y}
                    style={{
                      top: t.y / 1.8 + '%',
                      visibility: cursor && Math.abs(cursor.y - t.y) < 22 ? 'hidden' : 'visible',
                    }}
                  >
                    {f.money(t.label, history.data.currency)}
                  </span>
                ))}
                {cursor && point && (
                  <strong style={{ top: cursor.y / 1.8 + '%' }}>
                    {f.money(point.value, history.data.currency)}
                  </strong>
                )}
              </div>
              <input
                aria-label="Inspect portfolio value"
                className="v-scrub"
                type="range"
                min="0"
                max={points.length - 1}
                value={index}
                disabled={points.length < 2}
                aria-valuetext={
                  point ? labels[index] + ' · ' + f.money(point.value, history.data.currency) : ''
                }
                onChange={(e) => setSelected(Number(e.target.value))}
                onBlur={() => setSelected(null)}
              />
              <div className="v-caption type-caption text-secondary">
                <span>
                  {points.length} {points.length === 1 ? 'reading' : 'readings'} ·{' '}
                  {sameDay ? day(0) : day(0) + ' – ' + lastDay}
                  {paths.length > 1 ? ' · Gaps in data' : ''}
                </span>
                {selected !== null && last && (
                  <button type="button" className="auth-link" onClick={() => setSelected(null)}>
                    Latest {f.money(last.value, history.data.currency)}
                  </button>
                )}
              </div>
            </div>
          ) : !points.length ? (
            <ContentState>
              No readings in this range. Select All to see earlier values.
            </ContentState>
          ) : (
            <ContentState>Complete prices and FX are needed to plot portfolio value.</ContentState>
          )}
          {points.length === 1 && (
            <p className="type-caption text-secondary">
              First reading saved. The chart builds as your portfolio changes.
            </p>
          )}
          {point?.value === null && (
            <p role="status" className="type-caption text-secondary">
              Incomplete valuation · {point.valued}/{point.total} holdings valued. The chart leaves
              a gap.
            </p>
          )}
          {point?.marketAsOf && point.status === 'stale' && (
            <p className="type-caption text-secondary">
              Oldest price or FX · {f.date(point.marketAsOf)}
            </p>
          )}
          {point?.fixture && <p className="type-caption">Synthetic fixture data</p>}
          <details className="ui-details">
            <summary>Chart details</summary>
            <div className="ui-details-content">
              <p>
                Each step is a saved observation or the latest valuation. Steps are evenly spaced.
                Breaks mark missing data or gaps over one hour. Purchases and sales affect total
                value; this is not a performance or return chart. Cash is excluded.
              </p>
              <p>
                Saved at most once per minute, plus transaction changes. Live readings update
                between saved points. Up to 4,000 readings / 90 days, displayed in up to 400
                samples. Missing inputs create gaps; stale values remain labelled.
              </p>
              <p>
                Always in portfolio accounting currency. Past values are not converted using today’s
                display FX.
              </p>
              {point && (
                <p>
                  Price/FX as of {point.marketAsOf ? f.date(point.marketAsOf) : 'unavailable'} ·{' '}
                  {point.sources.join(' · ') || 'Current server valuation'}
                </p>
              )}
            </div>
          </details>
        </>
      )}
    </section>
  );
}
