import { WatchButton } from './planning-client';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { InstrumentMarket, InstrumentSearchResponse } from '@folio/shared';
import type { Instrument } from '@folio/shared';
import { Button, ContentState, DataStatus } from '../design-system/primitives';
import { api } from '../auth/client';
import { useSession } from '../auth/session';
import { useFinancialDisplay } from './client';
import { PriceChart } from './PriceChart';
import { AssetSearch } from './AssetSearch';
import { MarketStatistics } from './MarketStatistics';
import { RollingNumber } from './RollingNumber';
import { LiveStatus, useLiveInstrument } from './LiveMarket';
import { PortfolioValueChart } from './PortfolioValueChart';
import './market.css';
export function MarketPricePanel({
  instrumentId,
  compact = false,
  selector,
}: {
  instrumentId: string;
  compact?: boolean;
  selector?: ReactNode;
}) {
  useLiveInstrument(instrumentId.endsWith(':US') ? undefined : instrumentId);
  const f = useFinancialDisplay(),
    client = useQueryClient();
  const market = useQuery({
    queryKey: ['domain', 'market', instrumentId],
    queryFn: ({ signal }) =>
      api(
        '/instruments/' + encodeURIComponent(instrumentId) + '/market',
        InstrumentMarket,
        undefined,
        'GET',
        true,
        {},
        signal,
      ),
    staleTime: 30000,
    retry: false,
    refetchOnWindowFocus: false,
  });
  return (
    <section
      className="portfolio-panel market-price-panel"
      aria-label="Instrument market data"
      aria-busy={market.isFetching}
    >
      <div className="price-chart-toolbar">
        <h2>{market.data?.instrument.name ?? 'Asset price'}</h2>
        {selector}
        {!(market.data?.instrument.exchange === 'US' && !market.data.quote) && (
          <Button
            size="Compact"
            kind="Tertiary"
            disabled={market.isFetching}
            aria-label={market.isFetching ? 'Checking price' : 'Check price'}
            title={selector ? 'Check price' : undefined}
            onClick={() =>
              void market.refetch().then((result) => {
                if (result.isSuccess)
                  return client.invalidateQueries({
                    predicate: (q) =>
                      q.queryKey[0] === 'domain' &&
                      ['valuation', 'holdings', 'asset-detail'].includes(String(q.queryKey[1])),
                  });
              })
            }
          >
            {selector ? (
              <span aria-hidden="true">↻</span>
            ) : market.isFetching ? (
              'Checking…'
            ) : (
              'Check price'
            )}
          </Button>
        )}
      </div>
      {market.isPending ? (
        <ContentState loading>Loading market data…</ContentState>
      ) : market.error ? (
        <ContentState>
          <span role="alert">Market data could not be loaded. Please retry.</span>
        </ContentState>
      ) : (
        <>
          {!(market.data.instrument.exchange === 'US' && !market.data.quote) && (
            <div className="market-quote-heading">
              <div>
                <p className="type-caption text-secondary">
                  {market.data.instrument.symbol} · {market.data.instrument.exchange} ·{' '}
                  {market.data.instrument.currency}
                </p>
                <p className="type-metric">
                  <RollingNumber
                    value={f.price(
                      market.data.quote?.price ?? null,
                      market.data.instrument.currency,
                    )}
                  />
                </p>
              </div>
              <DataStatus
                state={
                  market.data.quote?.status === 'fresh'
                    ? 'Fresh'
                    : market.data.quote
                      ? 'Stale'
                      : 'Unavailable'
                }
              />
            </div>
          )}
          {market.data.quote ? (
            <p className="type-caption text-secondary">
              {market.data.quote.fixture
                ? 'Synthetic fixture'
                : market.data.quote.source.split(' · ')[0]}{' '}
              · {f.date(market.data.quote.asOf)}
              {market.data.quote.status === 'stale' ? ' · Not a current quote' : ''}
            </p>
          ) : market.data.instrument.exchange === 'US' ? (
            <div className="us-listing">
              <div>
                <strong>
                  {market.data.instrument.assetClass === 'etf' ? 'US ETF' : 'US stock'} ·{' '}
                  {market.data.instrument.symbol}
                </strong>
                <p className="type-caption text-secondary">Quotes unavailable in Folio</p>
              </div>
              <a
                className="auth-link"
                href={
                  'https://finance.yahoo.com/quote/' +
                  encodeURIComponent(market.data.instrument.symbol.replaceAll('.', '-')) +
                  '/'
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                View price &amp; chart on Yahoo Finance ↗
              </a>
            </div>
          ) : (
            <ContentState>Price unavailable for this asset.</ContentState>
          )}
          {market.data.quote && (
            <p className="type-caption text-secondary">Asset price · not portfolio performance</p>
          )}
          {market.data.history.status === 'available' && market.data.history.points.length ? (
            <PriceChart
              key={instrumentId}
              points={market.data.history.points}
              currency={market.data.instrument.currency}
              fixture={market.data.history.fixture}
            />
          ) : market.data.instrument.exchange === 'US' ? null : (
            <ContentState>Daily price history unavailable.</ContentState>
          )}
          {market.data.metrics &&
            (compact ? (
              <details className="ui-details">
                <summary>Market statistics</summary>
                <MarketStatistics
                  metrics={market.data.metrics}
                  currency={market.data.instrument.currency}
                />
              </details>
            ) : (
              <MarketStatistics
                metrics={market.data.metrics}
                currency={market.data.instrument.currency}
              />
            ))}
          <details className="ui-details">
            <summary>Source &amp; price details</summary>
            <div className="ui-details-content">
              <p>Listing · {market.data.instrument.metadataSource}</p>
              {market.data.quote && <p>Quote source: {market.data.quote.source}</p>}
              {market.data.unavailableReason && <p>{market.data.unavailableReason}</p>}
              <p>{market.data.history.label}</p>
              {market.data.history.reason && <p>{market.data.history.reason}</p>}
              <p>History source: {market.data.history.source ?? 'Unavailable'}</p>
              <p>Checked {f.date(market.data.checkedAt)}</p>
              {market.data.metrics && (
                <p>
                  Trading statistics: {market.data.metrics.source} ·{' '}
                  {f.date(market.data.metrics.asOf)}. Ratios{' '}
                  {market.data.metrics.ratiosCheckedAt
                    ? 'retrieved ' +
                      f.date(market.data.metrics.ratiosCheckedAt) +
                      '; provider financial-period date unavailable'
                    : 'unavailable'}
                  . A dash means not supplied or not applicable.
                </p>
              )}
              <p>
                Streaming depends on feed availability. Quotes may be cached for 30 seconds and
                daily history for five minutes.
              </p>
            </div>
          </details>
          {market.data.quote?.source.startsWith('CoinGecko') && (
            <a
              className="auth-link type-caption"
              href="https://www.coingecko.com/en/api"
              target="_blank"
              rel="noreferrer"
            >
              Data provided by CoinGecko
            </a>
          )}
        </>
      )}
    </section>
  );
}
export function DashboardPricePanel({ instruments }: { instruments: Instrument[] }) {
  const [selected, setSelected] = useState('portfolio');
  const id = instruments.some((i) => i.id === selected) ? selected : 'portfolio';
  const selector = (
    <label className="overview-chart-select">
      <span className="sr-only">Chart view</span>
      <select aria-label="Chart view" value={id} onChange={(e) => setSelected(e.target.value)}>
        <option value="portfolio">Total portfolio</option>
        {instruments.map((i) => (
          <option key={i.id} value={i.id}>
            {i.symbol} · {i.exchange}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="dashboard-price-section">
      {id ? (
        <>
          {id === 'portfolio' ? (
            <PortfolioValueChart selector={selector} />
          ) : (
            <MarketPricePanel key={id} instrumentId={id} compact selector={selector} />
          )}
        </>
      ) : (
        <section className="portfolio-panel">
          <h2>Explore asset prices</h2>
          <p className="type-body text-secondary">
            Find an asset to view its price and daily chart.
          </p>
          <Link className="auth-link" to="/markets/TCS%3ANSE">
            Explore TCS · NSE
          </Link>
        </section>
      )}
    </div>
  );
}
export function MarketScreen() {
  const { instrumentId = '' } = useParams(),
    session = useSession(),
    heading = useRef<HTMLHeadingElement>(null),
    navigate = useNavigate();
  const browse = useMutation({
    mutationFn: async (id: string) => {
      const response = await api(
        '/instruments/search?' + new URLSearchParams({ q: id, limit: '20' }),
        InstrumentSearchResponse,
      );
      if (!response.instruments.some((i) => i.id === id)) throw Error('Listing unavailable');
      return id;
    },
    onSuccess: (id) => navigate('/markets/' + encodeURIComponent(id)),
  });
  useEffect(() => {
    heading.current?.focus();
  }, [instrumentId]);
  return (
    <div className="portfolio-screen market-screen">
      <div className="portfolio-heading">
        <div>
          <h1 ref={heading} tabIndex={-1}>
            Explore assets
          </h1>
        </div>
        {instrumentId && <WatchButton id={instrumentId} />}
        {instrumentId && !session.data?.user.demoReadonly && (
          <Link
            className="auth-link"
            to={'/transactions/new?instrument=' + encodeURIComponent(instrumentId)}
          >
            Record transaction
          </Link>
        )}
      </div>
      {instrumentId && !instrumentId.endsWith(':US') && <LiveStatus />}
      <AssetSearch
        onSelect={(instrument) => navigate('/markets/' + encodeURIComponent(instrument.id))}
      />
      {instrumentId ? (
        <MarketPricePanel key={instrumentId} instrumentId={instrumentId} />
      ) : (
        <div className="market-discovery">
          <section className="portfolio-panel">
            <h2>Browse markets</h2>
            {browse.isError && (
              <p role="alert">Listing unavailable. Search by name or try again.</p>
            )}
            {[
              ['Indian stocks & ETFs', 'TCS:NSE', 'RELIANCE:BSE', 'NIFTYBEES:NSE'],
              ['US stocks', 'TSLA:US', 'NVDA:US', 'AAPL:US'],
              ['US ETFs', 'SPY:US', 'QQQ:US', 'VTI:US'],
              ['Crypto', 'BTC:CRYPTO', 'ETH:CRYPTO', 'SOL:CRYPTO'],
            ].map(([label, ...ids]) => (
              <div className="market-group" key={label}>
                <strong>{label}</strong>
                <div className="plan-actions">
                  {ids.map((id) => (
                    <Button
                      key={id}
                      size="Compact"
                      disabled={browse.isPending}
                      onClick={() => browse.mutate(id)}
                    >
                      {browse.isPending && browse.variables === id ? 'Loading…' : id.split(':')[0]}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </section>
          <section className="portfolio-panel">
            <h2>Market coverage</h2>
            <p>India · Upstox</p>
            <p>Crypto · Coinbase Exchange</p>
            <p>US · Nasdaq Trader listings</p>
            <p className="type-compact text-secondary">
              US prices and charts open on Yahoo Finance.
            </p>
            <Link className="auth-link" to="/watchlist">
              Open watchlist
            </Link>
          </section>
        </div>
      )}
    </div>
  );
}
