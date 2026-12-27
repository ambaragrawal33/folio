import { useId, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { InstrumentSearchResponse } from '@folio/shared';
import type { Instrument } from '@folio/shared';
import { Button, FormField } from '../design-system/primitives';
import { Icon } from '../design-system/Icon';
import { api } from '../auth/client';

export function InstrumentPicker({
  catalogue,
  value,
  onSelect,
}: {
  catalogue: readonly Instrument[];
  value: string;
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState(''),
    [submitted, setSubmitted] = useState('');
  const id = useId(),
    select = useRef<HTMLSelectElement>(null);
  const result = useQuery({
    queryKey: ['domain', 'instrument-discovery', submitted],
    queryFn: () =>
      api(
        '/instruments/search?' + new URLSearchParams({ q: submitted, limit: '20' }),
        InstrumentSearchResponse,
      ),
    retry: false,
  });
  const selected = catalogue.find((i) => i.id === value),
    found = result.data?.instruments ?? [];
  const choices =
    selected && !found.some((i) => i.id === selected.id) ? [selected, ...found] : found;
  const search = () => {
    setSubmitted(query.trim());
    if (query.trim() === submitted) void result.refetch();
  };
  return (
    <section className="instrument-picker" aria-label="Instrument discovery">
      <div className="instrument-search" data-figma="2:4830">
        <div className="instrument-search-field">
          <FormField
            label="Search instruments"
            type="search"
            value={query}
            maxLength={100}
            placeholder="Symbol or name"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                search();
              }
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                select.current?.focus();
              }
            }}
          />
          <Icon name="search" />
        </div>
        <Button
          disabled={result.isFetching}
          state={result.isFetching ? 'Disabled' : 'Default'}
          onClick={search}
        >
          Search
        </Button>
      </div>
      <p
        id={id + '-status'}
        className="type-caption text-secondary"
        role="status"
        aria-live="polite"
      >
        {result.isFetching
          ? 'Searching…'
          : result.error
            ? 'Instrument search unavailable. Retry; your existing selection is preserved.'
            : submitted && !found.length
              ? 'No matches. Try a symbol or name.'
              : `${found.length} result${found.length === 1 ? '' : 's'}${result.data?.truncated ? ' · refine your search for more' : ''} · check exchange and currency`}
      </p>
      {result.error && (
        <Button onClick={() => void result.refetch()}>Retry instrument search</Button>
      )}
      <label className="portfolio-select" htmlFor={id}>
        Instrument
        <select
          id={id}
          ref={select}
          aria-label="Canonical instrument"
          aria-describedby={id + '-status'}
          value={value}
          disabled={result.isPending}
          onChange={(e) => onSelect(e.target.value)}
        >
          <option value="">Choose instrument</option>
          {choices.map((i) => (
            <option key={i.id} value={i.id}>
              {i.symbol} · {i.exchange} · {i.currency} · {i.name}
            </option>
          ))}
        </select>
      </label>
      {selected && (
        <div className="instrument-selection type-compact" aria-label="Selected instrument">
          <strong>{selected.name}</strong>
          <p>
            {selected.id} · {selected.exchange} · {selected.currency} · {selected.assetClass}
          </p>
          <details className="ui-details">
            <summary>Instrument details</summary>
            <div className="ui-details-content">
              <p>Identity source: {selected.metadataSource}</p>
              <p>
                Verified alias: {selected.providerId}
                {selected.aliases?.length ? ' · ' + selected.aliases.join(' · ') : ''}. Selection
                does not guarantee a permitted market price.
              </p>
            </div>
          </details>
        </div>
      )}
      {result.data && (
        <details
          className="instrument-capabilities ui-details"
          aria-label="Discovery provider status"
        >
          <summary>Coverage &amp; sources</summary>
          <div className="ui-details-content">
            {result.data.providers.map((p) => (
              <p key={p.provider}>{p.reason}</p>
            ))}
            <p>
              Only verified instruments can be selected. Price availability depends on the source.
            </p>
          </div>
        </details>
      )}
    </section>
  );
}
