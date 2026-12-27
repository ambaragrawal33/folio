import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  NewsPage,
  NewsDetail,
  NewsFilters as Filters,
  countryLabels,
  topicLabels,
} from '@folio/shared';
import type { NewsQuery, NewsSourceId } from '@folio/shared';
import { api, ApiError } from '../auth/client';
import { useSession } from '../auth/session';
import { usePortfolios, useActivePortfolio, useFinancialDisplay } from '../domain/client';
import { Button, FormField, ContentState } from '../design-system/primitives';
import './news.css';
import { NewsFilters } from './NewsFilters';
import { EconomicReleases } from './EconomicReleases';
export function NewsScreen() {
  const queryClient = useQueryClient();
  const portfolios = usePortfolios(),
    session = useSession(),
    display = useFinancialDisplay();
  const portfolio = useActivePortfolio();
  const [view, setView] = useState<NewsQuery['view']>('market'),
    [search, setSearch] = useState(''),
    [query, setQuery] = useState(''),
    [source, setSource] = useState(''),
    [cursors, setCursors] = useState<string[]>([]),
    [selected, setSelected] = useState<string | null>(null);
  useEffect(() => {
    setCursors([]);
    setSelected(null);
  }, [portfolio?.id]);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const [filters, setFilters] = useState(Filters.parse({}));
  const [showReleases, setShowReleases] = useState(false);
  const params = new URLSearchParams({
    view,
    query,
    limit: '20',
    countries: filters.countries.join(','),
    topics: filters.topics.join(','),
    ...(source ? { source } : {}),
    ...(portfolio ? { portfolioId: portfolio.id } : {}),
    ...(cursors.length ? { cursor: cursors.at(-1)! } : {}),
  });
  const feed = useQuery({
    queryKey: [
      'news',
      session.data?.user.id,
      portfolio?.id,
      portfolio?.revision,
      params.toString(),
    ],
    queryFn: ({ signal }) => api('/news?' + params, NewsPage, undefined, 'GET', true, {}, signal),
    enabled: !portfolios.isPending && !portfolios.isError,
    retry: false,
    staleTime: 60000,
    refetchOnWindowFocus: false,
    refetchInterval: cursors.length ? false : 120000,
  });
  const detailParams = new URLSearchParams({ ...(portfolio ? { portfolioId: portfolio.id } : {}) });
  const detail = useQuery({
    queryKey: ['news-detail', session.data?.user.id, portfolio?.id, portfolio?.revision, selected],
    queryFn: ({ signal }) =>
      api('/news/' + selected + '?' + detailParams, NewsDetail, undefined, 'GET', true, {}, signal),
    enabled: Boolean(selected),
    retry: false,
    staleTime: 60000,
    refetchOnWindowFocus: false,
  });
  const reset = () => {
    setCursors([]);
    setSelected(null);
  };
  const invalidateNews = async () => {
    await Promise.all(
      ['news', 'news-detail'].map((key) =>
        queryClient.invalidateQueries({
          queryKey: [key, session.data?.user.id, portfolio?.id],
          refetchType: 'none',
        }),
      ),
    );
  };
  const reloadFirst = async () => {
    await invalidateNews();
    reset();
    if (!cursors.length) await feed.refetch();
  };
  const submit = async () => {
    await invalidateNews();
    reset();
    if (query === search.trim() && !cursors.length) void feed.refetch();
    setQuery(search.trim());
  };
  const error =
    feed.error instanceof ApiError ? feed.error.message : 'News could not be loaded. Please retry.';
  return (
    <section className="news-screen" aria-labelledby="news-title" data-figma="57:335">
      <header className="news-heading">
        <div>
          <h1 id="news-title" className="type-title">
            Market News
          </h1>
        </div>
        <p className="type-caption text-secondary">
          {feed.data ? 'Updated ' + display.date(feed.data.asOf) : 'Loading news view'}
        </p>
      </header>
      {feed.data?.fixture && (
        <aside className="demo-banner type-compact" aria-label="Synthetic news notice">
          <strong>Synthetic news fixtures · not live headlines</strong>
          <p>
            Isolated local/test/demo content exercises the real pipeline. It is not evidence of
            publisher entitlement or real news coverage.
          </p>
        </aside>
      )}
      <nav className="news-topics" aria-label="News categories">
        {(
          [
            ['', 'Latest'],
            ['tech', 'Tech'],
            ['finance', 'Finance'],
            ['crypto', 'Crypto'],
            ['business', 'Business'],
            ['monetary-policy', 'Monetary policy'],
          ] as const
        ).map(([topic, label]) => (
          <Button
            key={topic}
            aria-pressed={
              view === 'market' &&
              filters.topics.join(',') === topic &&
              !filters.countries.length &&
              !query &&
              !source
            }
            onClick={() => {
              setFilters(Filters.parse({ topics: topic ? [topic] : [] }));
              setView('market');
              setSource('');
              setSearch('');
              setQuery('');
              reset();
            }}
          >
            {label}
          </Button>
        ))}
      </nav>
      <div className="news-toolbar" data-figma="57:381">
        <div className="news-views" role="group" aria-label="News view">
          {(
            [
              ['for-you', 'For You'],
              ['market', 'Market'],
              ['portfolio', 'Portfolio'],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              state={view === value ? 'Selected' : 'Default'}
              aria-pressed={view === value}
              onClick={() => {
                setView(value);
                reset();
              }}
            >
              {label}
            </Button>
          ))}
        </div>
        <form
          className="news-search"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <FormField
            label="Search news"
            type="search"
            maxLength={100}
            value={search}
            placeholder="Search headlines"
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button
            type="submit"
            disabled={feed.isFetching}
            state={feed.isFetching ? 'Disabled' : 'Default'}
          >
            Search
          </Button>
        </form>
        <label className="news-source-filter type-caption">
          Source
          <select
            className="ds-control type-compact"
            value={source}
            onChange={(e) => {
              setSource(e.target.value as NewsSourceId);
              reset();
            }}
          >
            <option value="">All sources</option>
            {feed.data?.sources
              .filter((s) => s.enabled)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </select>
        </label>
        <Button
          kind="Tertiary"
          disabled={feed.isFetching}
          state={feed.isFetching ? 'Disabled' : 'Default'}
          onClick={() => {
            void reloadFirst();
          }}
        >
          Check latest
        </Button>
      </div>
      <NewsFilters
        key={JSON.stringify(filters)}
        value={filters}
        pending={feed.isFetching}
        onApply={(value) => {
          setFilters(value);
          reset();
        }}
      />
      {showReleases && (
        <div id="economic-data">
          <EconomicReleases
            owner={session.data?.user.id}
            countries={filters.countries.join(',')}
            topics={filters.topics.join(',')}
          />
        </div>
      )}
      {portfolios.isError && (
        <div role="alert">
          <p className="type-body">Portfolio context could not be loaded.</p>
          <Button onClick={() => void portfolios.refetch()}>Retry portfolio context</Button>
        </div>
      )}
      {feed.isFetching && (
        <p className="type-caption text-secondary" role="status">
          Checking news…
        </p>
      )}
      {feed.isError && (
        <div className="news-error" role="alert">
          <p className="type-body">{error}</p>
          <Button
            onClick={() => {
              void reloadFirst();
            }}
          >
            Retry from the first page
          </Button>
        </div>
      )}
      {feed.data?.sources.some(
        (s) => s.enabled && ['never', 'stale', 'partial', 'unavailable'].includes(s.status),
      ) && (
        <p className="type-compact text-secondary" role="status">
          Some sources are delayed. Showing the latest available releases.
        </p>
      )}
      <div className="news-layout">
        <div className="news-feed" aria-label="News headlines" aria-busy={feed.isFetching}>
          {!feed.data && feed.isPending && <ContentState loading />}
          {feed.data && !feed.data.items.length && (
            <ContentState>
              {feed.data.sources.filter((s) => !source || s.id === source).every((s) => !s.enabled)
                ? 'Live news sources are not enabled: publisher display/retention permissions remain unverified.'
                : filters.countries.length || filters.topics.length
                  ? 'No matching headlines. Select Latest to reset filters.'
                  : query
                    ? 'No headlines match this search.'
                    : view === 'portfolio'
                      ? 'No headlines match your currently held instruments.'
                      : 'No headlines are available yet.'}
            </ContentState>
          )}
          {feed.data?.items.map((article) => (
            <article
              className={'news-article' + (article.id === selected ? ' selected' : '')}
              key={article.id}
              data-figma="57:390"
            >
              <p className="type-caption text-secondary">
                {article.source} ·{' '}
                <time dateTime={article.publishedAt}>{display.date(article.publishedAt)}</time>
              </p>
              <h2>
                <Button
                  kind="Tertiary"
                  className="news-article-title"
                  aria-pressed={article.id === selected}
                  onClick={() => {
                    setSelected(article.id);
                    setTimeout(() => detailHeading.current?.focus(), 0);
                  }}
                >
                  {article.headline}
                </Button>
              </h2>
              <div className="news-row-footer">
                <p className="type-caption text-secondary">
                  {[
                    ...article.relevantInstruments,
                    ...(article.fixture ? ['Synthetic'] : []),
                    ...article.countries
                      .filter((c) => c !== 'unknown')
                      .map((c) => countryLabels[c]),
                    ...article.topics
                      .filter((t) => t !== 'uncategorized')
                      .map((t) => topicLabels[t]),
                  ].join(' · ')}
                </p>
                <a
                  className="type-caption foundation-link"
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open source ↗<span className="sr-only">: {article.headline} (new tab)</span>
                </a>
              </div>
            </article>
          ))}
          {(cursors.length > 0 || feed.data?.nextCursor) && (
            <nav className="news-pagination" aria-label="News pages">
              <Button
                disabled={!cursors.length || feed.isFetching}
                onClick={() => {
                  setCursors(cursors.slice(0, -1));
                  setSelected(null);
                }}
              >
                Previous
              </Button>
              <span className="type-caption">Page {cursors.length + 1}</span>
              <Button
                disabled={!feed.data?.nextCursor || feed.isFetching}
                onClick={() => {
                  if (feed.data?.nextCursor) {
                    setCursors([...cursors, feed.data.nextCursor]);
                    setSelected(null);
                  }
                }}
              >
                Next
              </Button>
            </nav>
          )}
        </div>
        <aside className="news-detail" aria-labelledby="news-detail-title" data-figma="57:415">
          {!selected && (
            <div className="news-brief">
              <h2>Economic data</h2>
              <p className="type-compact text-secondary">US inflation, payrolls and unemployment</p>
              <Button
                onClick={() => {
                  setShowReleases(!showReleases);
                  if (!showReleases)
                    requestAnimationFrame(() =>
                      document.getElementById('economic-data')?.scrollIntoView(),
                    );
                }}
              >
                {showReleases ? 'Hide economic release data' : 'Show economic release data'}
              </Button>
            </div>
          )}
          <h2 id="news-detail-title" ref={detailHeading} tabIndex={-1} className="type-body">
            Selected article
          </h2>
          {!selected && (
            <p className="type-compact text-secondary">
              Select a headline for details or open the source in a new tab.
            </p>
          )}
          {selected && detail.isPending && <ContentState loading />}
          {selected && detail.isError && (
            <div role="alert">
              <p className="type-compact">Article details are unavailable.</p>
              <Button onClick={() => void detail.refetch()}>Retry article</Button>
            </div>
          )}
          {detail.data && selected && (
            <>
              <h3 className="type-body">{detail.data.article.headline}</h3>
              {detail.data.article.snippet && (
                <p className="type-compact text-secondary">{detail.data.article.snippet}</p>
              )}
              <dl className="news-metadata type-compact">
                <dt>Source</dt>
                <dd>{detail.data.article.source}</dd>
                <dt>Published</dt>
                <dd>{display.date(detail.data.article.publishedAt)}</dd>
                <dt>Ingested</dt>
                <dd>{display.date(detail.data.article.ingestedAt)}</dd>
                <dt>Portfolio relevance</dt>
                <dd>
                  {detail.data.article.relevantInstruments.length
                    ? detail.data.article.relevantInstruments.join(', ')
                    : 'No current owned instrument match'}
                </dd>
                <dt>Relevance as of</dt>
                <dd>{display.date(detail.data.asOf)}</dd>
                <dt>Matched instruments</dt>
                <dd>{detail.data.article.instruments.join(', ') || 'No canonical match'}</dd>
                <dt>Country / market</dt>
                <dd>{detail.data.article.countries.map((c) => countryLabels[c]).join(', ')}</dd>
                <dt>Topics</dt>
                <dd>{detail.data.article.topics.map((t) => topicLabels[t]).join(', ')}</dd>
                <dt>Classification basis</dt>
                <dd>{detail.data.article.classification}</dd>
              </dl>
              <a
                className="foundation-link type-compact"
                href={detail.data.article.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Read at source ↗<span className="sr-only"> (new tab)</span>
              </a>
            </>
          )}
        </aside>
      </div>
      {feed.data && (
        <details className="news-source-status">
          <summary className="type-compact">Sources, freshness and methodology</summary>
          <p className="type-caption text-secondary">{feed.data.methodology}</p>
          {feed.data.sources.map((s) => (
            <div className="news-source-state" key={s.id}>
              <strong className="type-compact">
                {s.name} · {s.status}
              </strong>
              <p className="type-caption text-secondary">
                {s.reason ??
                  'Feed checks are bounded; publication time is separate from ingestion time.'}
              </p>
              <p className="type-caption text-secondary">
                Last successful check: {s.fetchedAt ? display.date(s.fetchedAt) : 'Unavailable'}
              </p>
            </div>
          ))}
        </details>
      )}
    </section>
  );
}
