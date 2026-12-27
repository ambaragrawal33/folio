import { useState } from 'react';
import { Link } from 'react-router-dom';
import { financialTone } from '@folio/shared';
import { Button, ContentState } from '../design-system/primitives';
import { useFinancialDisplay, useValuation } from './client';
import { PortfolioBoundary, DemoBanner, Panel, Allocation, Metric } from './PortfolioScreens';
import { PortfolioValueChart } from './PortfolioValueChart';
import { DisplayCurrencyNotice, useDisplayValues } from './DisplayValues';
import { LiveStatus } from './LiveMarket';
export default function Insights() {
  return <PortfolioBoundary>{(p) => <Report id={p.id} key={p.id} />}</PortfolioBoundary>;
}
function Report({ id }: { id: string }) {
  const valuation = useValuation(id),
    v = valuation.data,
    f = useFinancialDisplay(),
    d = useDisplayValues();
  const [filter, set] = useState('all');
  if (!v)
    return valuation.isPending ? (
      <ContentState loading />
    ) : (
      <ContentState>
        Valuation unavailable. <Button onClick={() => void valuation.refetch()}>Retry</Button>
      </ContentState>
    );
  const holdings = v.holdings.filter(
    (h) =>
      filter === 'all' ||
      (filter === 'missing' ? h.baseValue === null : financialTone(h.unrealizedBase) === filter),
  );
  return (
    <div className="portfolio-screen planning insights">
      <DemoBanner />
      <div className="portfolio-heading">
        <h1>Performance</h1>
        <div className="plan-actions">
          <LiveStatus />
          <Button
            size="Compact"
            disabled={valuation.isFetching}
            onClick={() => {
              void valuation.refetch();
              if (d.converted) void d.query.refetch();
            }}
          >
            Refresh
          </Button>
        </div>
      </div>
      <div className="portfolio-summary overview-metrics">
        <Metric
          label="Realized P&L"
          large
          value={d.total('realizedBase', v.realizedBase)}
          tone={financialTone(v.realizedBase)}
        />
        <Metric
          label="Unrealized P&L"
          value={d.total('unrealizedBase', v.unrealizedBase)}
          tone={financialTone(v.unrealizedBase)}
        />
        <Metric label="Net dividends" value={d.total('dividendBase', v.dividendBase)} />
        <Metric
          label="Return on remaining cost"
          value={f.percent(v.costBasedReturn)}
          tone={financialTone(v.costBasedReturn)}
        />
      </div>
      <p className="type-compact text-secondary">
        {valuation.error
          ? 'Refresh failed · Previous valuation'
          : v.status === 'partial'
            ? 'Incomplete valuation'
            : v.status === 'stale'
              ? 'Stale valuation'
              : v.status === 'empty'
                ? 'No open positions'
                : 'Latest valuation'}{' '}
        · {v.coverage.valued}/{v.coverage.total} priced{v.asOf ? ' · ' + f.date(v.asOf) : ''}
      </p>
      <DisplayCurrencyNotice />
      <div className="portfolio-two-columns">
        <PortfolioValueChart />
        <Allocation v={v} />
      </div>
      <div className="exposure-split">
        <Panel title="Position overview">
          <div className="breadth-grid">
            <Metric label="Open positions" value={String(v.holdings.length)} large />
            <Metric
              label="Gainers"
              value={String(
                v.holdings.filter((h) => financialTone(h.unrealizedBase) === 'positive').length,
              )}
            />
            <Metric
              label="Losers"
              value={String(
                v.holdings.filter((h) => financialTone(h.unrealizedBase) === 'negative').length,
              )}
            />
            <Metric label="Unpriced" value={String(v.coverage.total - v.coverage.valued)} />
          </div>
          <p className="type-compact text-secondary">Open positions by unrealized gain or loss.</p>
        </Panel>
        <Panel title="Concentration">
          {v.concentration?.length ? (
            v.concentration.map((c) => (
              <div key={c.dimension + c.label} className="plan-row plan-entry">
                <div>
                  <strong>{c.label}</strong>
                  <p className="type-caption text-secondary">
                    {c.dimension === 'sector'
                      ? 'Above 40% sector threshold'
                      : 'Above 25% position threshold'}
                  </p>
                </div>
                <strong className="type-numeric">{f.percent(c.weight)}</strong>
              </div>
            ))
          ) : (
            <p>
              {!v.holdings.length
                ? 'No holdings to assess.'
                : v.concentration
                  ? 'No tracked thresholds exceeded.'
                  : 'Weights require a complete valuation.'}
            </p>
          )}
          <p className="type-compact text-secondary">
            Sector data · {v.sectorCoverage.classified} of {v.sectorCoverage.total} classified
          </p>
          {v.sectorConcentrationUnavailableReason && (
            <p className="type-caption text-secondary">{v.sectorConcentrationUnavailableReason}</p>
          )}
        </Panel>
      </div>
      <Panel title="Position analysis">
        <div className="plan-actions">
          {[
            ['all', 'All'],
            ['positive', 'Gainers'],
            ['negative', 'Losers'],
            ['missing', 'Unpriced'],
          ].map(([key, name]) => (
            <Button
              key={key}
              size="Compact"
              aria-pressed={filter === key}
              onClick={() => set(key!)}
            >
              {name}
            </Button>
          ))}
        </div>
        {!holdings.length ? (
          <ContentState>
            {v.holdings.length ? (
              'No positions match this filter.'
            ) : (
              <Link className="auth-link" to="/holdings">
                View holdings
              </Link>
            )}
          </ContentState>
        ) : (
          <table className="portfolio-table" aria-label="Position analysis">
            <thead>
              <tr>
                <th>Asset</th>
                <th>Value</th>
                <th>Weight</th>
                <th>Remaining cost</th>
                <th>Unrealized P&amp;L</th>
                <th>Return</th>
              </tr>
            </thead>
            <tbody>
              {holdings.map((h) => (
                <tr key={h.instrumentId}>
                  <td data-label="Asset">
                    <Link
                      className="auth-link"
                      to={'/holdings/' + encodeURIComponent(h.instrumentId)}
                    >
                      {h.instrument.symbol} · {h.instrument.exchange}
                    </Link>
                  </td>
                  <td data-label="Value">{d.holding(h.instrumentId, 'baseValue', h.baseValue)}</td>
                  <td data-label="Weight">{f.percent(h.weight)}</td>
                  <td data-label="Remaining cost">
                    {d.holding(h.instrumentId, 'baseCost', h.baseCost)}
                  </td>
                  <td data-label="Unrealized P&L" data-tone={financialTone(h.unrealizedBase)}>
                    {d.holding(h.instrumentId, 'unrealizedBase', h.unrealizedBase)}
                  </td>
                  <td data-label="Return" data-tone={financialTone(h.baseReturn)}>
                    {f.percent(h.baseReturn)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
