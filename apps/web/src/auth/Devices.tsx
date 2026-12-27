import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Devices, GenericResponse } from '@folio/shared';
import { useState } from 'react';
import { api } from './client';
import { useSession } from './session';
import { Button } from '../design-system/primitives';
export function DeviceList({ clear }: { clear: () => void }) {
  const id = useSession().data?.user.id,
    client = useQueryClient(),
    [confirm, setConfirm] = useState(false);
  const devices = useQuery({
    queryKey: ['devices', id],
    queryFn: () => api('/me/sessions', Devices),
    retry: false,
  });
  const revoke = useMutation({
    mutationFn: (id: string) => api('/me/sessions/revoke', GenericResponse, { id }),
    onSuccess: (_, id) => {
      if (id === 'all') clear();
      else void client.invalidateQueries({ queryKey: ['devices'] });
    },
  });
  return (
    <div className="plan-stack type-compact">
      <h3>Signed-in devices</h3>
      {devices.isPending ? (
        'Checking sessions…'
      ) : devices.error ? (
        <Button onClick={() => void devices.refetch()}>Retry sessions</Button>
      ) : (
        devices.data.sessions.map((s) => (
          <div className="plan-row" key={s.id}>
            <div>
              <strong>{s.device}</strong>
              <p className="text-secondary type-caption">
                Signed in {new Date(s.startedAt).toLocaleString('en-IN')}
              </p>
            </div>
            {s.current ? (
              <span className="type-caption text-secondary">This device</span>
            ) : (
              <Button
                size="Compact"
                disabled={revoke.isPending}
                onClick={() => revoke.mutate(s.id)}
              >
                End session
              </Button>
            )}
          </div>
        ))
      )}
      {confirm ? (
        <div className="plan-actions">
          <Button
            kind="Destructive"
            disabled={revoke.isPending}
            onClick={() => revoke.mutate('all')}
          >
            Confirm sign out everywhere
          </Button>
          <Button onClick={() => setConfirm(false)}>Cancel</Button>
        </div>
      ) : (
        <Button onClick={() => setConfirm(true)}>Sign out everywhere</Button>
      )}
      {revoke.isError && <p role="alert">{revoke.error.message}</p>}
      {revoke.isSuccess && <p role="status">{revoke.data.message}</p>}
    </div>
  );
}
