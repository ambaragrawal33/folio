import { AlertListener } from './AlertSound';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plan, UpdatePlan } from '@folio/shared';
import { Link } from 'react-router-dom';
import { useSession } from '../auth/session';
import { api, ApiError } from '../auth/client';
import { Button } from '../design-system/primitives';
import { OverviewIcon } from './OverviewIcon';

export function usePlan(poll = false) {
  const user = useSession().data?.user;
  const key = ['planning', user?.id];
  const client = useQueryClient();
  const enabled = Boolean(user && !user.demoReadonly);
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => api('/planning', Plan, undefined, 'GET', true, {}, signal),
    enabled,
    staleTime: 20000,
    refetchInterval: poll ? 15000 : false,
    refetchIntervalInBackground: false,
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: (change: UpdatePlan['change'] | 'check') =>
      change === 'check'
        ? api('/planning/check', Plan, {})
        : api(
            '/planning',
            Plan,
            UpdatePlan.parse({ change, version: query.data?.version }),
            'PATCH',
          ),
    onSuccess: async (data, change) => {
      await client.cancelQueries({ queryKey: key, exact: true });
      client.setQueryData(key, data);
      if (change !== 'check' && (change.action === 'goal' || change.action === 'removeGoal'))
        await client.invalidateQueries({ queryKey: ['domain', 'management'] });
      if (change === 'check')
        await client.invalidateQueries({ queryKey: ['plan-prices', user?.id] });
    },
    onError: () => {
      void client.invalidateQueries({ queryKey: key });
    },
  });
  const error = mutation.error ?? query.error;
  return {
    query,
    mutation,
    enabled,
    error: error
      ? error instanceof ApiError
        ? error.message
        : 'Could not validate your changes. Check the fields and try again.'
      : null,
  };
}
export function NotificationButton() {
  const { query, enabled } = usePlan(true);
  const owner = useSession().data?.user.id;
  if (!enabled || !owner) return null;
  const count = query.data?.notifications.filter((n) => !n.read).length;
  return (
    <>
      <AlertListener key={owner} owner={owner} plan={query.data} />
      <Link
        className="plan-bell"
        to="/alerts#inbox"
        aria-label={count ? 'Notifications, ' + count + ' unread' : 'Notifications'}
      >
        <OverviewIcon path="/alerts" />
        {count ? <strong>{count}</strong> : null}
      </Link>
    </>
  );
}
export function WatchButton({ id }: { id: string }) {
  const { query, mutation, enabled, error } = usePlan();
  if (!enabled) return null;
  const saved = query.data?.watchlist.includes(id);
  return (
    <div className="plan-watch">
      {query.isError ? (
        <Button size="Compact" onClick={() => void query.refetch()}>
          Retry watchlist
        </Button>
      ) : (
        <Button
          size="Compact"
          disabled={!query.data || mutation.isPending}
          aria-pressed={Boolean(saved)}
          onClick={() => mutation.mutate({ action: 'watch', instrumentId: id, save: !saved })}
        >
          {saved ? '★ Saved' : '☆ Watch'}
        </Button>
      )}
      {error && (
        <p className="type-caption text-negative" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
