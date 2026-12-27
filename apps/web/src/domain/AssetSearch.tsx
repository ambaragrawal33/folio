import { useEffect, useId, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { InstrumentSearchResponse } from '@folio/shared';
import type { Instrument } from '@folio/shared';
import { Button } from '../design-system/primitives';
import { Icon } from '../design-system/Icon';
import { api } from '../auth/client';

export function AssetSearch({
  onSelect,
  selectedInstrument,
  onEditingChange,
}: {
  onSelect: (instrument: Instrument) => void;
  selectedInstrument?: Instrument | undefined;
  onEditingChange?: (editing: boolean) => void;
}) {
  const id = useId(),
    input = useRef<HTMLInputElement>(null),
    selection = useRef<Instrument | null>(null);
  const [query, setQuery] = useState(''),
    [term, setTerm] = useState(''),
    [open, setOpen] = useState(false),
    [active, setActive] = useState(-1);
  useEffect(() => {
    if (selectedInstrument && selection.current?.id !== selectedInstrument.id) {
      selection.current = selectedInstrument;
      setQuery(selectedInstrument.symbol);
      setTerm(selectedInstrument.symbol);
      setOpen(false);
      setActive(-1);
    }
  }, [selectedInstrument]);
  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim()), 350);
    return () => clearTimeout(timer);
  }, [query]);
  const result = useQuery({
    queryKey: ['domain', 'asset-suggestions', term],
    queryFn: ({ signal }) =>
      api(
        '/instruments/search?' + new URLSearchParams({ q: term, limit: '20' }),
        InstrumentSearchResponse,
        undefined,
        'GET',
        true,
        {},
        signal,
      ),
    enabled: Boolean(term) && open,
    staleTime: 60000,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const choices = term === query.trim() ? (result.data?.instruments ?? []) : [];
  const pending = open && Boolean(query.trim()) && (term !== query.trim() || result.isFetching);
  function choose(instrument: Instrument) {
    selection.current = instrument;
    setQuery(instrument.symbol);
    setOpen(false);
    setActive(-1);
    onEditingChange?.(false);
    onSelect(instrument);
  }
  function submit() {
    if (!query.trim()) {
      input.current?.focus();
      return;
    }
    if (
      selection.current &&
      selection.current.symbol.toLowerCase() === query.trim().toLowerCase()
    ) {
      choose(selection.current);
      return;
    }
    setTerm(query.trim());
    setOpen(true);
    if (term !== query.trim() || result.isPending) return;
    const exact = choices.filter((i) =>
      [i.id, i.symbol, i.name].some((v) => v.toLowerCase() === query.trim().toLowerCase()),
    );
    if (active >= 0 && choices[active]) choose(choices[active]);
    else if (exact.length === 1) choose(exact[0]!);
    else if (choices.length === 1) choose(choices[0]!);
    else if (result.isError) void result.refetch();
    input.current?.focus();
  }
  return (
    <div
      className="asset-search"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <div className="asset-search-row">
        <div className="asset-search-field">
          <label htmlFor={id} className="sr-only">
            Search assets
          </label>
          <Icon name="search" />
          <input
            ref={input}
            id={id}
            type="search"
            role="combobox"
            autoComplete="off"
            aria-autocomplete="list"
            aria-expanded={open && Boolean(query.trim())}
            aria-controls={id + '-results'}
            aria-activedescendant={open && choices[active] ? id + '-' + active : undefined}
            placeholder="Search assets"
            maxLength={50}
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(event) => {
              selection.current = null;
              onEditingChange?.(true);
              setQuery(event.target.value);
              setActive(-1);
              setOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                setOpen(false);
                setActive(-1);
                event.stopPropagation();
                if (selectedInstrument) {
                  selection.current = selectedInstrument;
                  setQuery(selectedInstrument.symbol);
                  setTerm(selectedInstrument.symbol);
                  onEditingChange?.(false);
                }
              }
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                setOpen(true);
                setActive((previous) =>
                  !choices.length
                    ? -1
                    : previous < 0
                      ? event.key === 'ArrowDown'
                        ? 0
                        : choices.length - 1
                      : (previous + (event.key === 'ArrowDown' ? 1 : -1) + choices.length) %
                        choices.length,
                );
              }
              if (event.key === 'Enter') {
                event.preventDefault();
                submit();
              }
            }}
          />
        </div>
        <Button
          size="Compact"
          onClick={submit}
          disabled={pending}
          state={pending ? 'Disabled' : 'Default'}
        >
          Search
        </Button>
      </div>
      {open && query.trim() && (
        <div className="asset-search-results">
          <p className="sr-only" role="status">
            {pending ? 'Searching assets' : `${choices.length} suggestions`}
          </p>
          <ul
            role="listbox"
            id={id + '-results'}
            aria-label="Asset suggestions"
            aria-busy={pending}
          >
            {choices.map((instrument, index) => (
              <li
                key={instrument.id}
                id={id + '-' + index}
                role="option"
                aria-label={
                  instrument.symbol +
                  ' · ' +
                  instrument.name +
                  ' · ' +
                  instrument.exchange +
                  ' · ' +
                  instrument.currency
                }
                aria-selected={active === index}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(instrument)}
              >
                <span>
                  <strong>{instrument.symbol}</strong>
                  <span className="type-caption text-secondary">{instrument.name}</span>
                </span>
                <span className="type-caption text-secondary">
                  {instrument.exchange} · {instrument.currency}
                </span>
              </li>
            ))}
          </ul>
          {!choices.length && (
            <p className="type-compact text-secondary" role="status">
              {pending
                ? 'Searching…'
                : result.isError
                  ? 'Search unavailable. Try again.'
                  : 'No matching assets.'}
            </p>
          )}
          {!pending &&
            result.data?.providers.some(
              (p) => p.provider === 'nasdaq' && p.status === 'unavailable',
            ) && (
              <p role="status" className="type-caption text-secondary">
                US directory offline · Saved listings only
              </p>
            )}
          {!pending &&
            result.data?.providers.some(
              (p) => p.provider === 'upstox' && p.status === 'unavailable',
            ) && (
              <p className="type-caption text-secondary">
                Indian-market search unavailable. Showing saved matches.
              </p>
            )}
        </div>
      )}
    </div>
  );
}
