import { useQuery } from '@tanstack/react-query';
import { InstrumentMarket } from '@folio/shared';
import type { Instrument } from '@folio/shared';
import { api } from '../auth/client';
import { useFinancialDisplay } from './client';
import { MarketPricePanel } from './MarketScreen';
import { RollingNumber } from './RollingNumber';
import { useLiveInstrument } from './LiveMarket';

// Timestamp presentation only; the existing backend remains date/FX authority.
export function tradingDateFromUtc(value: string, exchange: Instrument['exchange']) {
  const date = new Date(value + ':00.000Z');
  if (!Number.isFinite(date.getTime())) return '';
  const timeZone =
    exchange === 'NSE' || exchange === 'BSE'
      ? 'Asia/Kolkata'
      : exchange === 'US'
        ? 'America/New_York'
        : 'UTC';
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone,
  }).format(date);
}

function MarketRow({ id }: { id: string }) {
  useLiveInstrument(id);
  const f = useFinancialDisplay();
  const market = useQuery({
    queryKey: ['domain', 'market', id],
    queryFn: ({ signal }) =>
      api(
        '/instruments/' + encodeURIComponent(id) + '/market',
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
  const quote = market.data?.quote;
  return (
    <li className="transaction-market-row">
      <div>
        <a
          className="auth-link type-compact"
          href={'/markets/' + encodeURIComponent(id)}
          target="_blank"
          rel="noreferrer"
          aria-label={id + ' market details (opens in a new tab)'}
        >
          {market.data?.instrument.symbol ?? id.split(':')[0]}
        </a>
        <span className="type-caption text-secondary">
          {market.data?.instrument.exchange ?? id.split(':')[1]} ·{' '}
          {market.isPending
            ? 'Loading…'
            : quote
              ? quote.status === 'stale'
                ? 'Stale'
                : 'Current'
              : 'Unavailable'}
        </span>
      </div>
      <div>
        <span className="type-numeric">
          <RollingNumber
            value={f.price(
              quote?.price ?? null,
              market.data?.instrument.currency ?? (id.endsWith('CRYPTO') ? 'USD' : 'INR'),
            )}
          />
        </span>
        <span className="type-caption text-secondary">
          {quote
            ? (quote.fixture ? 'Synthetic fixture · ' : quote.source.split(' · ')[0] + ' · ') +
              f.date(quote.asOf)
            : 'No current quote'}
        </span>
      </div>
    </li>
  );
}

export function TransactionMarket({ instrument }: { instrument: Instrument | undefined }) {
  const otherIds = ['TCS:NSE', 'INFY:NSE', 'BTC:CRYPTO'].filter((id) => id !== instrument?.id);
  return (
    <aside className="transaction-market" aria-label="Market reference">
      {instrument ? (
        <>
          <p className="type-caption text-secondary">Current market price</p>
          <MarketPricePanel key={instrument.id} instrumentId={instrument.id} compact />
        </>
      ) : (
        <section className="portfolio-panel">
          <h2>Current price</h2>
          <p className="type-compact text-secondary">
            Select an asset to view its price and chart.
          </p>
        </section>
      )}
      <section className="portfolio-panel">
        <h2>Other instruments</h2>
        <ul className="transaction-market-list">
          {otherIds.map((id) => (
            <MarketRow id={id} key={id} />
          ))}
        </ul>
      </section>
    </aside>
  );
}
