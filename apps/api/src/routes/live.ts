import type { Request, Response } from 'express';
import { LiveSnapshot } from '@folio/shared';
import type { DisplayCurrency } from '@folio/shared';
import type { z } from 'zod';
import type { DomainService } from '../services/domain.ts';
import type { Identity } from '../services/auth.ts';
import { HttpError } from '../utils/http-error.ts';
const connections = new Map<string, number>();
const activeConnections = new Set<() => void>();
export function closeLiveConnections() {
  for (const close of activeConnections) close();
}
export async function streamPortfolio(
  _req: Request,
  res: Response,
  service: DomainService,
  authenticate: () => Promise<Identity>,
  portfolioId: string,
  currency: z.infer<typeof DisplayCurrency>,
  extra: string[],
) {
  let identity = await authenticate();
  let context = await service.liveContext(identity, portfolioId, extra);
  const userId = identity.user._id.toHexString();
  if ((connections.get(userId) ?? 0) >= 3)
    throw new HttpError(429, 'LIVE_CONNECTION_LIMIT', 'Close another live view and retry.');
  if (res.destroyed) return;
  connections.set(userId, (connections.get(userId) ?? 0) + 1);
  let closed = false,
    pending = false,
    queued = true,
    lastAuth = Date.now(),
    lastContext = Date.now();
  let release = () => {};
  const close = () => {
    if (closed) return;
    closed = true;
    release();
    clearInterval(timer);
    clearTimeout(lifetime);
    activeConnections.delete(close);
    const count = (connections.get(userId) ?? 1) - 1;
    if (count > 0) connections.set(userId, count);
    else connections.delete(userId);
    res.end();
  };
  const timer = setInterval(() => void publish(), 1000);
  timer.unref();
  const lifetime = setTimeout(close, 4 * 60 * 1000);
  lifetime.unref();
  activeConnections.add(close);
  res.on('close', close);
  res.status(200).set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-store, no-transform',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  const changed = () => {
    queued = true;
  };
  try {
    release = service.liveFeed?.subscribe(context.instruments, changed) ?? (() => {});
  } catch {
    res.write(
      'event: unavailable\ndata: {"message":"Live subscription capacity reached. Retry later."}\n\n',
    );
    close();
    return;
  }
  async function publish() {
    if (closed || pending || (!queued && Date.now() - lastContext < 5000)) return;
    pending = true;
    queued = false;
    try {
      if (Date.now() - lastAuth >= 15000) {
        identity = await authenticate();
        lastAuth = Date.now();
      }
      if (Date.now() - lastContext >= 5000) {
        const next = await service.liveContext(identity, portfolioId, extra);
        if (next.portfolio.revision !== context.portfolio.revision) {
          release();
          context = next;
          release = service.liveFeed?.subscribe(context.instruments, changed) ?? (() => {});
        }
        lastContext = Date.now();
      }
      const quotes = await service.currentQuotes(context.instruments);
      const { valuation, revision } = await service.valuationState(identity, portfolioId, quotes);
      const display = await service.display(identity, portfolioId, currency, valuation);
      if (revision !== context.portfolio.revision) {
        lastContext = 0;
        queued = true;
      }
      if (closed) return;
      const data = LiveSnapshot.parse({
        portfolioId,
        revision,
        generatedAt: new Date().toISOString(),
        valuation,
        display,
        quotes,
        providers: service.liveFeed?.statesFor(context.instruments) ?? [],
      });
      const text = 'event: snapshot\ndata: ' + JSON.stringify(data) + '\n\n';
      if (Buffer.byteLength(text) > 2 * 1024 * 1024 || !res.write(text)) close();
      if (!data.providers.length) close();
    } catch {
      if (!closed)
        res.write(
          'event: unavailable\ndata: {"message":"Live updates interrupted. Retry the connection."}\n\n',
        );
      close();
    } finally {
      pending = false;
    }
  }
  await publish();
}
