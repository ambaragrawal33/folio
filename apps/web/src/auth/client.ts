import { create } from 'zustand';
import type { z } from 'zod';
import { ErrorEnvelope, SessionResponse } from '@folio/shared';
import { useTheme } from '../state/theme';
export const useAccess = create<{
  token: string | null;
  userId?: string;
  status: 'loading' | 'anonymous' | 'authenticated' | 'expired';
}>(() => ({ token: null, status: 'loading' }));
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
let refreshing: Promise<z.infer<typeof SessionResponse> | null> | null = null;
let sessionQueue: Promise<void> = Promise.resolve();
function sessionOperation<T>(work: () => Promise<T>): Promise<T> {
  const run = () =>
    'locks' in navigator ? navigator.locks.request('folio-refresh', work) : work();
  const result = sessionQueue.then(run, run);
  sessionQueue = result.then(
    () => {},
    () => {},
  );
  return result;
}
export async function api<T>(
  path: string,
  schema: z.ZodType<T>,
  input?: unknown,
  method = input === undefined ? 'GET' : 'POST',
  retry = true,
  headers: Record<string, string> = {},
  signal?: AbortSignal,
): Promise<T> {
  return schema.parse(await (await request(path, input, method, retry, headers, signal)).json());
}
export async function request(
  path: string,
  input?: unknown,
  method = input === undefined ? 'GET' : 'POST',
  retry = true,
  headers: Record<string, string> = {},
  signal?: AbortSignal,
): Promise<Response> {
  let response: Response;
  const initial = useAccess.getState();
  const owner = initial.token ? initial.userId : undefined;
  try {
    const send = () => {
      const token = useAccess.getState().token;
      return fetch('/api/v1' + path, {
        ...(signal ? { signal } : {}),
        method,
        credentials: 'same-origin',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
          'X-Folio-CSRF': '1',
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
        },
        ...(input === undefined ? {} : { body: JSON.stringify(input) }),
      });
    };
    const cookieMutation =
      [
        '/auth/login',
        '/auth/logout',
        '/me/sessions/revoke',
        '/auth/reset-password',
        '/auth/change-password',
        '/auth/demo',
      ].includes(path) ||
      (path === '/me' && method === 'DELETE');
    response = await (cookieMutation ? sessionOperation(send) : send());
  } catch {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    throw new ApiError(
      503,
      'SERVER_UNAVAILABLE',
      'Unable to reach Folio. Please try again shortly.',
    );
  }
  if (response.status === 401 && retry && !path.startsWith('/auth/')) {
    const active = useAccess.getState();
    if (owner && (!active.token || active.userId !== owner))
      throw new ApiError(401, 'ACCOUNT_CHANGED', 'Account changed. Reopen the page.');
    const refreshed = await refreshSession();
    if (refreshed && (!owner || refreshed.user.id === owner))
      return request(path, input, method, false, headers, signal);
    useAccess.setState({ token: null, status: 'expired' });
  }
  if (!response.ok) {
    const data = ErrorEnvelope.safeParse(await response.json().catch(() => null));
    throw new ApiError(
      response.status,
      data.success ? data.data.error.code : 'REQUEST_FAILED',
      data.success ? data.data.error.message : 'The request failed. Please try again.',
    );
  }
  return response;
}
export function acceptSession(session: z.infer<typeof SessionResponse>) {
  useAccess.setState({
    token: session.accessToken,
    userId: session.user.id,
    status: 'authenticated',
  });
  if (!new URLSearchParams(window.location.search).has('theme'))
    useTheme.getState().setTheme(session.user.preferences.theme);
}
export async function refreshSession() {
  if (refreshing) return refreshing;
  const run = async () => {
    try {
      const prior = useAccess.getState();
      const session = await api('/auth/refresh', SessionResponse, {}, 'POST', false);
      // A different tab may have replaced the refresh cookie. Never replay an edit as that account.
      if (prior.token && prior.userId && prior.userId !== session.user.id) {
        useAccess.setState({ token: null, status: 'expired' });
        return null;
      }
      acceptSession(session);
      return session;
    } catch {
      useAccess.setState({ token: null, status: 'anonymous' });
      return null;
    }
  };
  refreshing = sessionOperation(run).finally(() => {
    refreshing = null;
  });
  return refreshing;
}
