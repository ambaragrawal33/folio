import { useQuery } from '@tanstack/react-query';
import { EconomicPage } from '@folio/shared';
import { api } from '../auth/client';
import { Button, ContentState } from '../design-system/primitives';
import { useFinancialDisplay } from '../domain/client';
export function EconomicReleases({
  countries,
  topics,
  owner,
}: {
  countries: string;
  topics: string;
  owner: string | undefined;
}) {
  const display = useFinancialDisplay();
  const params = new URLSearchParams({ countries, topics });
  const releases = useQuery({
    queryKey: ['economic-releases', owner, countries, topics],
    queryFn: ({ signal }) =>
      api('/news/economic-releases?' + params, EconomicPage, undefined, 'GET', true, {}, signal),
    retry: false,
    staleTime: 60000,
    refetchOnWindowFocus: false,
  });
  return (
    <section
      className="news-economic"
      aria-labelledby="economic-title"
      aria-busy={releases.isFetching}
    >
      <div className="news-views">
        <h2 id="economic-title" className="type-body">
          Economic release data
        </h2>
        <Button
          className="news-release-control"
          disabled={releases.isFetching}
          state={releases.isFetching ? 'Disabled' : 'Default'}
          onClick={() => void releases.refetch()}
        >
          Check release data
        </Button>
      </div>
      <p className="type-caption text-secondary">
        Verified coverage: US CPI-U, nonfarm payroll and unemployment only. Latest reported values,
        not forecasts. Country/topic filters apply; article search, source and portfolio relevance
        do not filter these separate national measures.
      </p>
      {releases.isFetching && (
        <p role="status" className="type-caption">
          Checking release data…
        </p>
      )}
      {releases.isError && (
        <div role="alert">
          <p className="type-compact">
            Economic releases could not be loaded. No values have been invented.
          </p>
          <Button className="news-release-control" onClick={() => void releases.refetch()}>
            Retry release data
          </Button>
        </div>
      )}
      {releases.data?.fixture && (
        <p className="auth-notice type-compact" role="note">
          Synthetic economic fixtures — not official BLS observations.
        </p>
      )}
      {releases.data?.sources.some((s) => s.enabled && s.status !== 'fresh') && (
        <p className="type-compact text-secondary" role="status">
          Some release feeds are stale, unavailable or not yet checked. Last validated observations
          are retained; their reference periods and source dates are not advanced.
        </p>
      )}
      {releases.data && !releases.data.items.length && (
        <ContentState>
          No verified numerical releases match these filters. Other-country coverage is not enabled.
        </ContentState>
      )}
      <div className="news-economic-grid">
        {releases.data?.items.map((r) => (
          <article className="news-article" key={r.metric}>
            <h3 className="type-compact">{r.label}</h3>
            <p className="type-metric">
              {r.value}
              {r.unit === 'percent' ? '%' : ' jobs'}
            </p>
            <p className="type-compact">
              Period: {r.period} ·{' '}
              {r.adjustment === 'SA' ? 'Seasonally adjusted' : 'Not seasonally adjusted'}
            </p>
            <p className="type-caption text-secondary">
              {r.basis}
              {r.comparisonPeriod ? ' · Compared with ' + r.comparisonPeriod : ''}
            </p>
            <p className="type-caption">
              {r.preliminary ? 'Preliminary' : 'No preliminary marker reported'} ·{' '}
              {r.revision === 'revised'
                ? 'Revised marker reported'
                : 'Revision status not indicated; values may change'}
            </p>
            <p className="type-caption text-secondary">
              Source check:{' '}
              {releases.data?.sources.find((s) => s.id === r.sourceId)?.status ?? 'never'}. This
              describes the feed check, not the month represented by the value.
            </p>
            <details>
              <summary className="type-compact">Source and timing</summary>
              <dl className="news-metadata type-caption">
                <dt>Source</dt>
                <dd>{r.source}</dd>
                <dt>Series</dt>
                <dd>{r.seriesId}</dd>
                <dt>Feed update</dt>
                <dd>{display.date(r.reportedAt)}</dd>
                <dt>Observed</dt>
                <dd>{display.date(r.observedAt)}</dd>
              </dl>
              <p className="type-caption text-secondary">
                Feed update is not claimed to be the original release instant. Reference periods
                differ across measures.
              </p>
              <a
                className="foundation-link type-caption"
                href={r.dataUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {r.fixture ? 'Synthetic provenance' : 'BLS source series'} ↗
                <span className="sr-only">: {r.label} (new tab)</span>
              </a>
            </details>
          </article>
        ))}
      </div>
      {releases.data && (
        <details>
          <summary className="type-compact">Release freshness and methodology</summary>
          <p className="type-caption text-secondary">{releases.data.methodology}</p>
          {releases.data.sources.map((s) => (
            <div className="news-source-state" key={s.id}>
              <p className="type-compact">
                {s.name} · {s.status}
              </p>
              <p className="type-caption text-secondary">
                Last successful check: {s.fetchedAt ? display.date(s.fetchedAt) : 'Unavailable'}.
                Monthly reference period is separate.
              </p>
            </div>
          ))}
        </details>
      )}
    </section>
  );
}
