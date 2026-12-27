import { SoundSettings } from './AlertSound';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router-dom';
import { goalProgress, PlanPrices, UpdatePlan } from '@folio/shared';
import type { Instrument, Plan, Portfolio } from '@folio/shared';
import { useSession } from '../auth/session';
import { api } from '../auth/client';
import { Button, ContentState, FormField } from '../design-system/primitives';
import { useFinancialDisplay, useValuation } from './client';
import { usePlan } from './planning-client';
import { AssetSearch } from './AssetSearch';
import { Panel, PortfolioBoundary, DemoBanner } from './PortfolioScreens';
import { MarketPricePanel } from './MarketScreen';

type Edit = {
  data: Plan;
  busy: boolean;
  save: (change: UpdatePlan['change'] | 'check', done?: () => void) => void;
};
type Goal = Plan['goals'][number];
export default function Planning({ page }: { page: string }) {
  const { query, mutation, enabled, error } = usePlan();
  const title = page === '/goals' ? 'Goals' : page === '/alerts' ? 'Alerts' : 'Watchlist';
  const [message, setMessage] = useState('');
  const save: Edit['save'] = (change, done) => {
    setMessage('');
    if (!query.data || mutation.isPending) return;
    mutation.mutate(change, {
      onSuccess: () => {
        done?.();
        setMessage(
          change === 'check'
            ? 'Check finished. Only fresh quotes can trigger alerts.'
            : {
                watch:
                  change.action === 'watch' && change.save
                    ? 'Added to watchlist.'
                    : 'Removed from watchlist.',
                goal: 'Goal saved.',
                removeGoal: 'Goal removed.',
                alert: 'Price alert created.',
                removeAlert: 'Alert removed.',
                read: 'Marked as read.',
                readAll: 'Inbox marked as read.',
              }[change.action],
        );
      },
    });
  };
  const edit = query.data ? { data: query.data, busy: mutation.isPending, save } : null;
  return (
    <div className="portfolio-screen planning">
      <div className="portfolio-heading">
        <h1>{title}</h1>
        {enabled && page !== '/goals' && (
          <Link
            className="auth-link type-compact"
            to={page === '/alerts' ? '/watchlist' : '/alerts'}
          >
            {page === '/alerts' ? 'View watchlist' : 'Manage alerts'}
          </Link>
        )}
      </div>
      {!enabled ? (
        <>
          <DemoBanner />
          <ContentState>
            Sign in with a personal account to manage {title.toLowerCase()}.
          </ContentState>
        </>
      ) : (
        <>
          {error ? (
            <p role="alert" className="text-negative">
              {error}{' '}
              <Button
                size="Compact"
                onClick={() => {
                  mutation.reset();
                  void query.refetch();
                }}
              >
                Reload
              </Button>
            </p>
          ) : (
            message && (
              <p className="type-compact text-secondary" role="status">
                {message}
              </p>
            )
          )}
          {edit ? (
            page === '/goals' ? (
              <PortfolioBoundary>
                {(p) => <Goals key={p.id} {...edit} portfolio={p} />}
              </PortfolioBoundary>
            ) : (
              <Markets {...edit} alerts={page === '/alerts'} />
            )
          ) : query.isPending ? (
            <ContentState loading />
          ) : null}
        </>
      )}
    </div>
  );
}

function Goals({ portfolio, data, busy, save }: Edit & { portfolio: Portfolio }) {
  const [editing, setEditing] = useState<Goal | null>(null),
    [error, setError] = useState(''),
    [removing, setRemoving] = useState('');
  const valuation = useValuation(portfolio.id),
    v = valuation.data,
    f = useFinancialDisplay();
  const total = v?.complete && !valuation.error ? v.totalValue : null;
  const goals = data.goals.filter((g) => g.portfolioId === portfolio.id);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date());
  return (
    <div className="plan-grid">
      <Panel title={portfolio.name}>
        <p className="type-caption text-secondary">Portfolio value · INR</p>
        <p className="type-metric">{valuation.isPending ? 'Loading…' : f.money(total)}</p>
        <p className="type-compact text-secondary">
          {valuation.error
            ? 'Valuation unavailable'
            : v?.status === 'stale'
              ? 'Stale valuation'
              : v && !v.complete
                ? 'Incomplete valuation'
                : v?.asOf
                  ? 'As of ' + f.date(v.asOf)
                  : 'No holdings yet'}{' '}
          · Each goal compares against the full portfolio.
        </p>
        {valuation.error && (
          <Button onClick={() => void valuation.refetch()}>Retry valuation</Button>
        )}
        {!goals.length && (
          <ContentState>No goals yet. Set a target for this portfolio.</ContentState>
        )}
        {goals.map((g) => {
          const p = goalProgress(total, g.target);
          return (
            <div key={g.id} className="plan-entry">
              <div className="plan-row">
                <div>
                  <strong>{g.name}</strong>
                  <p className="type-caption text-secondary">
                    {today > g.due && !p?.reached ? 'Past due' : 'Due'} ·{' '}
                    {new Intl.DateTimeFormat('en-GB', {
                      dateStyle: 'medium',
                      timeZone: 'Asia/Kolkata',
                    }).format(new Date(g.due))}
                  </p>
                </div>
                <strong className="type-numeric">{p ? f.percent(p.ratio) : '—'}</strong>
              </div>
              {p && (
                <div className="plan-track">
                  <span style={{ width: p.fill + '%' }} />
                </div>
              )}
              <div className="plan-row">
                <span className="type-compact">Target {f.money(g.target)}</span>
                <span className="type-compact">
                  {!p
                    ? 'Progress unavailable'
                    : p.reached
                      ? 'Target reached'
                      : f.money(p.remaining) + ' to go'}
                </span>
              </div>
              <div className="plan-actions">
                {removing === g.id ? (
                  <>
                    <Button
                      kind="Destructive"
                      disabled={busy}
                      onClick={() =>
                        save({ action: 'removeGoal', id: g.id }, () => {
                          setRemoving('');
                          if (editing?.id === g.id) setEditing(null);
                        })
                      }
                    >
                      Confirm removal
                    </Button>
                    <Button onClick={() => setRemoving('')}>Cancel</Button>
                  </>
                ) : (
                  <>
                    <Button
                      size="Compact"
                      onClick={() => {
                        setEditing(g);
                        setError('');
                        requestAnimationFrame(() =>
                          document.getElementById('goal-editor')?.focus(),
                        );
                      }}
                    >
                      Edit
                    </Button>
                    <Button size="Compact" kind="Tertiary" onClick={() => setRemoving(g.id)}>
                      Remove
                    </Button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </Panel>
      <Panel title={editing ? 'Edit goal' : 'New goal'}>
        <form
          key={editing?.id ?? 'new'}
          className="plan-stack"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const fields = new FormData(form);
            const goal = {
              id: editing?.id ?? crypto.randomUUID(),
              name: String(fields.get('name')).trim(),
              target: String(fields.get('target')).trim(),
              due: String(fields.get('due')),
              portfolioId: portfolio.id,
            };
            const change = { action: 'goal' as const, goal };
            if (!UpdatePlan.safeParse({ version: data.version, change }).success) {
              setError('Enter a name and a positive INR amount with at most two decimal places.');
              return;
            }
            setError('');
            save(change, () => {
              form.reset();
              setEditing(null);
            });
          }}
        >
          <FormField
            label="Goal name"
            name="name"
            id="goal-editor"
            defaultValue={editing?.name ?? ''}
            required
            maxLength={100}
            placeholder="Emergency fund"
          />
          <FormField
            label="Target amount · INR"
            inputMode="decimal"
            name="target"
            defaultValue={editing?.target ?? ''}
            required
          />
          <FormField
            label="Target date"
            type="date"
            min={editing && editing.due < today ? editing.due : today}
            name="due"
            defaultValue={editing?.due ?? ''}
            required
          />
          {error && (
            <p role="alert" className="text-negative">
              {error}
            </p>
          )}
          <div className="plan-actions">
            <Button kind="Primary" type="submit" disabled={busy}>
              {editing ? 'Save changes' : 'Create goal'}
            </Button>
            {editing && (
              <Button
                onClick={() => {
                  setEditing(null);
                  setError('');
                }}
              >
                Cancel
              </Button>
            )}
          </div>
        </form>
      </Panel>
    </div>
  );
}

function Markets({ data, busy, save, alerts }: Edit & { alerts: boolean }) {
  const [selection, select] = useState<Instrument>(),
    [editing, setEditing] = useState(false),
    [error, setError] = useState(''),
    [removing, setRemoving] = useState('');
  const user = useSession().data?.user,
    f = useFinancialDisplay(),
    location = useLocation();
  const prices = useQuery({
    queryKey: ['plan-prices', user?.id, data.watchlist, data.alerts.map((a) => a.instrumentId)],
    queryFn: ({ signal }) =>
      api('/planning/prices', PlanPrices, undefined, 'GET', true, {}, signal),
    enabled: Boolean(data.watchlist.length || data.alerts.length),
    staleTime: 30000,
    refetchInterval: 60000,
    refetchIntervalInBackground: false,
    retry: false,
  });
  const item = (id: string) => prices.data?.items.find((row) => row.instrument.id === id);
  const chosen = !editing ? selection : undefined;
  const chartId = chosen?.id ?? (!alerts && !editing ? data.watchlist[0] : undefined);
  const unread = data.notifications.filter((n) => !n.read).length;
  const quoteLine = (id: string) => {
    const q = item(id)?.quote;
    return (
      <div className="plan-quote">
        <strong className="type-numeric">
          {prices.isPending ? 'Checking…' : q ? f.price(q.price, q.currency) : 'Unavailable'}
        </strong>
        {q && (
          <p className="type-caption text-secondary">
            {q.fixture ? 'Synthetic fixture' : q.source.split(' · ')[0]} · {q.status} ·{' '}
            {f.date(q.asOf)}
          </p>
        )}
      </div>
    );
  };
  const inbox = (
    <section className="portfolio-panel" id="inbox">
      <div className="plan-row">
        <h2>Notifications · {unread} unread</h2>
        {unread > 0 && (
          <Button disabled={busy} size="Compact" onClick={() => save({ action: 'readAll' })}>
            Mark all read
          </Button>
        )}
      </div>
      {!data.notifications.length && (
        <p className="type-compact text-secondary">Price crossings will appear here.</p>
      )}
      {data.notifications.map((n) => (
        <div className="plan-row plan-entry" key={n.id + n.firedAt}>
          <div>
            <strong>
              {n.read ? '' : 'New · '}
              {n.instrumentId} crossed {n.direction} {n.currency} {n.target}
            </strong>
            <p className="type-caption text-secondary">
              {n.fixture ? 'Synthetic fixture · ' : ''}
              {f.date(n.firedAt)}
            </p>
          </div>
          {!n.read && (
            <Button
              size="Compact"
              disabled={busy}
              onClick={() => save({ action: 'read', id: n.id, firedAt: n.firedAt })}
            >
              Mark read
            </Button>
          )}
        </div>
      ))}
    </section>
  );
  const inboxFirst = alerts && location.hash === '#inbox';
  return (
    <>
      {alerts && <SoundSettings />}
      {inboxFirst && inbox}
      <div className={alerts ? 'plan-grid' : 'plan-grid watch-grid'}>
        <div className="plan-stack">
          <Panel title={alerts ? 'New price alert' : 'Find an asset'}>
            <AssetSearch
              selectedInstrument={selection}
              onEditingChange={setEditing}
              onSelect={(i) => {
                select(i);
                setError('');
              }}
            />
            {chosen && (
              <>
                <div className="plan-row">
                  <strong>
                    {chosen.symbol} · {chosen.exchange}
                  </strong>
                  <Link className="auth-link" to={'/markets/' + encodeURIComponent(chosen.id)}>
                    Asset details
                  </Link>
                </div>
                {alerts ? (
                  <form
                    className="plan-stack"
                    key={chosen.id}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.currentTarget,
                        fields = new FormData(form);
                      const change = {
                        action: 'alert',
                        alert: {
                          id: crypto.randomUUID(),
                          instrumentId: chosen.id,
                          currency: chosen.currency,
                          target: String(fields.get('target')).trim(),
                          direction: fields.get('direction'),
                          mode: fields.get('mode'),
                        },
                      };
                      const result = UpdatePlan.safeParse({ change, version: data.version });
                      if (!result.success) {
                        setError('Enter a positive price with up to 12 decimal places.');
                        return;
                      }
                      setError('');
                      save(result.data.change, () => form.reset());
                    }}
                  >
                    <label>
                      Notify me when the price
                      <select name="direction">
                        <option value="above">Crosses above</option>
                        <option value="below">Crosses below</option>
                      </select>
                    </label>
                    <FormField
                      label={'Target price · ' + chosen.currency}
                      name="target"
                      required
                      inputMode="decimal"
                    />
                    <label>
                      Frequency
                      <select name="mode">
                        <option value="once">Once</option>
                        <option value="recurring">Recurring · 24h cooldown</option>
                      </select>
                    </label>
                    {error && (
                      <p role="alert" className="text-negative">
                        {error}
                      </p>
                    )}
                    <Button type="submit" kind="Primary" disabled={busy}>
                      Create alert
                    </Button>
                  </form>
                ) : data.watchlist.includes(chosen.id) ? (
                  <p role="status">Saved to watchlist</p>
                ) : (
                  <Button
                    kind="Primary"
                    disabled={busy}
                    onClick={() => save({ action: 'watch', instrumentId: chosen.id, save: true })}
                  >
                    Add to watchlist
                  </Button>
                )}
              </>
            )}
            {alerts && (
              <p className="text-secondary type-caption">
                The first fresh quote sets your starting price. Checks run about once a minute.
              </p>
            )}
          </Panel>
          {chartId && (
            <div id="watch-chart" tabIndex={-1}>
              <MarketPricePanel key={chartId} instrumentId={chartId} compact />
            </div>
          )}
        </div>
        <div className="plan-stack">
          <section className="portfolio-panel">
            <div className="plan-row">
              <h2>
                {alerts
                  ? 'Price alerts · ' + data.alerts.length
                  : 'Saved assets · ' + data.watchlist.length + ' / 50'}
              </h2>
              {alerts
                ? data.alerts.length > 0 && (
                    <Button size="Compact" disabled={busy} onClick={() => save('check')}>
                      Check now
                    </Button>
                  )
                : data.watchlist.length > 0 && (
                    <Button
                      size="Compact"
                      disabled={prices.isFetching}
                      onClick={() => void prices.refetch()}
                    >
                      {prices.isFetching ? 'Checking…' : 'Refresh prices'}
                    </Button>
                  )}
            </div>
            {prices.error && (
              <p role="alert">Unable to refresh prices. Previous results may be outdated.</p>
            )}
            {alerts ? (
              data.alerts.length ? (
                data.alerts.map((a) => (
                  <div key={a.id} className="plan-entry">
                    <div className="plan-row">
                      <div>
                        <Link
                          className="auth-link"
                          to={'/markets/' + encodeURIComponent(a.instrumentId)}
                        >
                          {a.instrumentId}
                        </Link>
                        <p>
                          {a.direction === 'above' ? 'Above' : 'Below'} {a.currency} {a.target}
                        </p>
                      </div>
                      {quoteLine(a.instrumentId)}
                    </div>
                    <div className="plan-row">
                      <span className="type-caption text-secondary">
                        {a.firedAt && a.mode === 'once'
                          ? 'Triggered · ' + f.date(a.firedAt)
                          : a.lastAt
                            ? (a.mode === 'once' ? 'Once' : 'Recurring') +
                              ' · Last fresh quote ' +
                              f.date(a.lastAt)
                            : (a.mode === 'once' ? 'Once' : 'Recurring') +
                              ' · Waiting for a new quote'}
                      </span>
                      {removing === a.id ? (
                        <div className="plan-actions">
                          <Button
                            size="Compact"
                            kind="Destructive"
                            disabled={busy}
                            onClick={() => save({ action: 'removeAlert', id: a.id })}
                          >
                            Confirm removal
                          </Button>
                          <Button size="Compact" onClick={() => setRemoving('')}>
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button size="Compact" kind="Tertiary" onClick={() => setRemoving(a.id)}>
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <ContentState>No alerts yet. Search for an asset to set a price.</ContentState>
              )
            ) : data.watchlist.length ? (
              data.watchlist.map((id) => (
                <div key={id} className="plan-entry">
                  <div className="plan-row">
                    <div>
                      <Link className="auth-link" to={'/markets/' + encodeURIComponent(id)}>
                        {id}
                      </Link>
                      <p className="text-secondary type-compact">{item(id)?.instrument.name}</p>
                    </div>
                    {quoteLine(id)}
                  </div>
                  <div className="plan-actions">
                    <Button
                      size="Compact"
                      onClick={() => {
                        setEditing(false);
                        select(item(id)?.instrument);
                        requestAnimationFrame(() =>
                          document.getElementById('watch-chart')?.focus(),
                        );
                      }}
                      disabled={!item(id)}
                    >
                      Chart
                    </Button>
                    <Link
                      className="auth-link type-compact"
                      to={'/transactions/new?instrument=' + encodeURIComponent(id)}
                    >
                      Record transaction
                    </Link>
                    <Button
                      kind="Tertiary"
                      size="Compact"
                      disabled={busy}
                      onClick={() => save({ action: 'watch', instrumentId: id, save: false })}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <ContentState>Save an asset to follow its price across portfolios.</ContentState>
            )}
          </section>
          {alerts && !inboxFirst && inbox}
        </div>
      </div>
    </>
  );
}
