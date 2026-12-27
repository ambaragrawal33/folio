import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { CreatePortfolioInput, Portfolio } from '@folio/shared';
import { api, ApiError } from '../auth/client';
import { useSession } from '../auth/session';
import { Button, FormField } from '../design-system/primitives';
import { useActivePortfolio, useDisplayCurrency, usePortfolios } from './client';
import { displayCurrencies, usePortfolioView } from './portfolio-view';

export function PortfolioControls({ settings = false }: { settings?: boolean }) {
  const list = usePortfolios(),
    active = useActivePortfolio(),
    currency = useDisplayCurrency();
  const user = useSession().data?.user;
  const navigate = useNavigate(),
    location = useLocation();
  const update = usePortfolioView((s) => s.update);
  return (
    <div className={settings ? 'portfolio-controls settings-fields' : 'portfolio-context'}>
      <label className={settings ? 'portfolio-select' : 'context-field'}>
        <span className={settings ? 'type-compact' : 'sr-only'}>
          {settings ? 'Active portfolio' : 'Portfolio'}
        </span>
        <select
          className="context-selector portfolio-selector type-compact"
          aria-label={settings ? 'Active portfolio' : 'Portfolio'}
          value={active?.id ?? ''}
          disabled={!user || list.isPending}
          onChange={(event) => {
            const id = event.target.value;
            if (id === '__new') {
              navigate('/settings?newPortfolio=1#portfolio-defaults');
              return;
            }
            if (id === '__manage') {
              navigate('/settings#portfolio-defaults');
              return;
            }
            if (!user || !list.data?.portfolios.some((p) => p.id === id)) return;
            update(user.id, { portfolioId: id });
            if (
              location.pathname.startsWith('/transactions/new') ||
              location.pathname.startsWith('/holdings/')
            )
              navigate('/dashboard');
          }}
        >
          {!active && <option value="">No portfolio</option>}
          {list.data?.portfolios.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {(list.data?.portfolios.filter((item) => item.name === p.name).length ?? 0) > 1
                ? ' · ' + p.id.slice(-6)
                : ''}
            </option>
          ))}
          {!user?.demoReadonly && <option value="__new">+ New portfolio</option>}
          {!settings && <option value="__manage">Manage portfolios</option>}
        </select>
      </label>
      <label className={settings ? 'portfolio-select' : 'context-field'}>
        <span className={settings ? 'type-compact' : 'sr-only'}>
          {settings ? 'Portfolio display currency' : 'Display currency'}
        </span>
        <select
          className="context-selector currency-selector type-compact"
          aria-label={settings ? 'Portfolio display currency' : 'Display currency'}
          value={currency}
          disabled={!user}
          title="Display currency only. Ledger and historical accounting stay in the portfolio's base currency."
          onChange={(event) => {
            const chosen = displayCurrencies.find((c) => c === event.target.value);
            if (chosen && user) update(user.id, { currency: chosen });
          }}
        >
          {displayCurrencies.map((c) => (
            <option key={c} value={c}>
              {c}
              {c === 'INR'
                ? ' ₹'
                : c === 'USD'
                  ? ' $'
                  : c === 'EUR'
                    ? ' €'
                    : c === 'GBP'
                      ? ' £'
                      : ''}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export function NewPortfolio() {
  const user = useSession().data?.user,
    location = useLocation(),
    navigate = useNavigate();
  const client = useQueryClient(),
    update = usePortfolioView((s) => s.update);
  const [open, setOpen] = useState(false),
    [name, setName] = useState(''),
    [error, setError] = useState('');
  const attempt = useRef<{ key: string; name: string } | null>(null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (open) form.current?.querySelector('input')?.focus();
  }, [open]);
  useEffect(() => {
    if (new URLSearchParams(location.search).has('newPortfolio')) setOpen(true);
  }, [location.search]);
  const creation = useMutation({
    mutationFn: (input: { name: string }) =>
      api('/portfolios', Portfolio, input, 'POST', true, {
        'Idempotency-Key': attempt.current!.key,
      }),
    onSuccess: async (portfolio) => {
      if (user) update(user.id, { portfolioId: portfolio.id });
      await client.invalidateQueries({ queryKey: ['domain'] });
      attempt.current = null;
      setOpen(false);
      setName('');
      navigate('/dashboard');
    },
  });
  const uncertain =
    creation.isError && (!(creation.error instanceof ApiError) || creation.error.status >= 500);
  if (user?.demoReadonly) return null;
  if (!open)
    return (
      <Button size="Compact" onClick={() => setOpen(true)}>
        New portfolio
      </Button>
    );
  return (
    <form
      ref={form}
      className="portfolio-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setError('');
        const input = CreatePortfolioInput.safeParse({ name });
        if (!input.success) {
          setError(
            'Enter a name of 1–100 characters using letters, numbers or simple punctuation.',
          );
          return;
        }
        if (!attempt.current || attempt.current.name !== input.data.name)
          attempt.current = { name: input.data.name, key: crypto.randomUUID() };
        creation.mutate(input.data);
      }}
    >
      <FormField
        label="New portfolio name"
        value={name}
        maxLength={100}
        disabled={creation.isPending || uncertain}
        onChange={(e) => setName(e.target.value)}
      />
      {(error || creation.error) && (
        <p role="alert" className="type-compact text-negative">
          {error ||
            (creation.error instanceof ApiError
              ? creation.error.message
              : 'Creation could not be confirmed. Retry the same request.')}
        </p>
      )}
      <Button size="Compact" kind="Primary" type="submit" disabled={creation.isPending}>
        {creation.isPending ? 'Creating…' : uncertain ? 'Retry creation' : 'Create portfolio'}
      </Button>
    </form>
  );
}
