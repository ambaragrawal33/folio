import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { LiveSnapshot } from '@folio/shared';
import type { InstrumentMarket, AssetDetailResponse } from '@folio/shared';
import type { LiveSnapshot as Snapshot } from '@folio/shared';
import type { z } from 'zod';
import { request, useAccess } from '../auth/client';
import { useSession } from '../auth/session';
import { useActivePortfolio, useDisplayCurrency } from './client';
import { Button } from '../design-system/primitives';
type Status = 'idle' | 'connecting' | 'live' | 'partial' | 'reconnecting' | 'unavailable';
type Context = {
  register: (id: string) => () => void;
  retry: () => void;
  status: Status;
  providers: Snapshot['providers'];
};
const LiveContext = createContext<Context | null>(null);
export function useLiveInstrument(id: string | undefined) {
  const register = useContext(LiveContext)?.register;
  useEffect(() => (id && register ? register(id) : undefined), [id, register]);
}
export function LiveStatus() {
  const live = useContext(LiveContext);
  if (!live || live.status === 'idle') return null;
  return (
    <div className="live-status type-caption" aria-label="Live market connection">
      <span className="live-indicator" data-connected={live.status === 'live'} aria-hidden="true" />
      <span>
        {live.status === 'live'
          ? 'Live updates'
          : live.status === 'partial'
            ? 'Partly live'
            : live.status === 'connecting'
              ? 'Connecting…'
              : live.status === 'reconnecting'
                ? 'Reconnecting…'
                : 'Updates unavailable'}
      </span>
      {['unavailable', 'partial'].includes(live.status) && (
        <Button size="Compact" kind="Tertiary" onClick={live.retry}>
          Retry live updates
        </Button>
      )}
      <details className="ui-details">
        <summary>Feed details</summary>
        <div className="ui-details-content">
          {live.providers.map((p) => (
            <p key={p.provider}>
              {p.provider === 'upstox' ? 'Upstox' : 'Coinbase'} · {p.status}
              {p.reason ? ' · ' + p.reason : ''}
            </p>
          ))}
          <p>
            Provider updates are coalesced up to once per second. Exchange hours, liquidity and
            network latency apply. FX is a dated daily reference. History remains daily closes.
          </p>
        </div>
      </details>
    </div>
  );
}
export function LiveMarketProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient(),
    portfolio = useActivePortfolio(),
    currency = useDisplayCurrency();
  const user = useSession().data?.user,
    authenticated = useAccess((s) => s.status === 'authenticated');
  const location = useLocation();
  const [refs, setRefs] = useState<Record<string, number>>({}),
    [visible, setVisible] = useState(!document.hidden),
    [retryKey, setRetryKey] = useState(0);
  const [status, setStatus] = useState<Status>('idle'),
    [providers, setProviders] = useState<Snapshot['providers']>([]);
  const register = useCallback((id: string) => {
    setRefs((old) => ({ ...old, [id]: (old[id] ?? 0) + 1 }));
    return () =>
      setRefs((old) => {
        const next = { ...old };
        if ((next[id] ?? 0) > 1) next[id]!--;
        else delete next[id];
        return next;
      });
  }, []);
  const retry = useCallback(() => setRetryKey((k) => k + 1), []);
  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  const ids = Object.keys(refs).sort().join(',');
  const enabled =
    authenticated &&
    portfolio &&
    !user?.demoReadonly &&
    !user?.localFixture &&
    visible &&
    /^\/(dashboard|holdings|markets|transactions|analytics|performance|goals|watchlist|alerts)(?:\/|$)/.test(
      location.pathname,
    );
  useEffect(() => {
    if (!enabled || !portfolio || !user) {
      setStatus('idle');
      setProviders([]);
      return;
    }
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined,
      failures = 0,
      lastHoldings = 0;
    setStatus('connecting');
    setProviders([]);
    function apply(snapshot: Snapshot) {
      if (
        controller.signal.aborted ||
        snapshot.portfolioId !== portfolio!.id ||
        useAccess.getState().status !== 'authenticated' ||
        client.getQueryData<{ user: { id: string } }>(['me'])?.user.id !== user!.id
      )
        return;
      client.setQueryData(['domain', 'valuation', portfolio!.id], snapshot.valuation);
      client.setQueryData(['domain', 'display', portfolio!.id, currency], snapshot.display);
      const current = new Map(snapshot.quotes.map((q) => [q.instrumentId, q]));
      for (const [key, data] of client.getQueriesData<z.infer<typeof InstrumentMarket>>({
        queryKey: ['domain', 'market'],
      })) {
        if (!data) continue;
        const quote = current.get(data.instrument.id);
        if (quote) client.setQueryData(key, { ...data, quote, checkedAt: snapshot.generatedAt });
      }
      for (const [key, data] of client.getQueriesData<z.infer<typeof AssetDetailResponse>>({
        queryKey: ['domain', 'asset-detail', portfolio!.id],
      })) {
        if (!data) continue;
        if (data.revision !== snapshot.revision) {
          void client.invalidateQueries({ queryKey: key, exact: true });
          continue;
        }
        const holding = snapshot.valuation.holdings.find(
          (h) => h.instrumentId === data.instrument.id,
        );
        if (holding)
          client.setQueryData(key, {
            ...data,
            holding,
            valuation: {
              ...data.valuation,
              status: snapshot.valuation.status,
              asOf: snapshot.valuation.asOf,
              coverage: snapshot.valuation.coverage,
              complete: snapshot.valuation.complete,
            },
          });
      }
      if (Date.now() - lastHoldings > 5000) {
        lastHoldings = Date.now();
        void client.invalidateQueries({ queryKey: ['domain', 'holdings', portfolio!.id] });
        void client.invalidateQueries({ queryKey: ['domain', 'tax'] });
      }
      setProviders(snapshot.providers);
      const live = snapshot.providers.filter((p) => p.status === 'live').length;
      setStatus(
        live === snapshot.providers.length && live > 0
          ? 'live'
          : live > 0
            ? 'partial'
            : snapshot.providers.some((p) => p.status === 'connecting')
              ? 'connecting'
              : snapshot.providers.some((p) => p.status === 'reconnecting')
                ? 'reconnecting'
                : 'unavailable',
      );
    }
    function markDisconnected() {
      client.setQueryData<Snapshot['valuation']>(['domain', 'valuation', portfolio!.id], (v) =>
        v
          ? {
              ...v,
              status: v.status === 'fresh' ? 'stale' : v.status,
              holdings: v.holdings.map((h) => ({
                ...h,
                quote: h.quote ? { ...h.quote, status: 'stale' } : null,
              })),
            }
          : v,
      );
      const allowed = new Set(ids.split(','));
      const current = client.getQueryData<Snapshot['valuation']>([
        'domain',
        'valuation',
        portfolio!.id,
      ]);
      for (const h of current?.holdings ?? []) allowed.add(h.instrumentId);
      for (const [key, data] of client.getQueriesData<z.infer<typeof InstrumentMarket>>({
        queryKey: ['domain', 'market'],
      })) {
        if (data?.quote && allowed.has(data.instrument.id))
          client.setQueryData(key, { ...data, quote: { ...data.quote, status: 'stale' } });
      }
    }
    async function connect() {
      let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
      try {
        const response = await request(
          '/portfolios/' +
            portfolio!.id +
            '/live?' +
            new URLSearchParams({ currency, instruments: ids }),
          undefined,
          'GET',
          true,
          {},
          controller.signal,
        );
        if (!response.headers.get('content-type')?.includes('text/event-stream') || !response.body)
          throw new Error('Invalid stream');
        reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '',
          received = false,
          unsupported = false;
        while (!controller.signal.aborted) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          if (buffer.length > 2 * 1024 * 1024) throw new Error('Oversized live response');
          let end: number;
          while ((end = buffer.indexOf('\n\n')) >= 0) {
            const event = buffer.slice(0, end);
            buffer = buffer.slice(end + 2);
            const data = event
              .split('\n')
              .find((line) => line.startsWith('data: '))
              ?.slice(6);
            if (!data) continue;
            if (event.startsWith('event: unavailable')) throw new Error('Live unavailable');
            const frame = LiveSnapshot.parse(JSON.parse(data));
            if (frame.portfolioId !== portfolio!.id || frame.display.currency !== currency)
              throw new Error('Mismatched live scope');
            apply(frame);
            received = true;
            unsupported = frame.providers.length === 0;
          }
        }
        if (controller.signal.aborted) return;
        if (unsupported) {
          setStatus('unavailable');
          return;
        }
        if (received) failures = 0;
        throw new Error('Stream ended');
      } catch {
        if (controller.signal.aborted) return;
        markDisconnected();
        failures++;
        if (failures > 5) {
          setStatus('unavailable');
          return;
        }
        setStatus('reconnecting');
        timer = setTimeout(() => void connect(), Math.min(30000, 1000 * 2 ** (failures - 1)));
      } finally {
        await reader?.cancel().catch(() => {});
      }
    }
    void connect();
    return () => {
      controller.abort();
      if (timer) clearTimeout(timer);
    };
  }, [
    Boolean(enabled),
    portfolio?.id,
    portfolio?.revision,
    user?.id,
    currency,
    ids,
    retryKey,
    client,
  ]);
  const value = useMemo(
    () => ({ register, retry, status, providers }),
    [register, retry, status, providers],
  );
  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>;
}
