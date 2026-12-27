import { EventEmitter } from 'node:events';
import { Types } from 'mongoose';
import { afterEach, it, expect, vi } from 'vitest';
import type { Request, Response } from 'express';
import type { DomainService } from '../src/services/domain.ts';
import type { Identity } from '../src/services/auth.ts';
import { streamPortfolio, closeLiveConnections } from '../src/routes/live.ts';
import { valuePortfolio } from '../src/services/financial/valuation.ts';
import { displayValuation } from '../src/services/financial/display.ts';
class Reply extends EventEmitter {
  destroyed = false;
  ended = false;
  headers: Record<string, string> = {};
  frames: string[] = [];
  accept = true;
  status() {
    return this;
  }
  set(headers: Record<string, string>) {
    this.headers = headers;
    return this;
  }
  flushHeaders() {}
  write(text: string) {
    this.frames.push(text);
    return this.accept;
  }
  end() {
    if (this.ended) return;
    this.ended = true;
    this.emit('close');
  }
}
afterEach(() => {
  closeLiveConnections();
  vi.useRealTimers();
});
function setup() {
  const userId = new Types.ObjectId(),
    identity = { user: { _id: userId } } as unknown as Identity;
  const v = valuePortfolio([], [], [], {}, 'INR');
  const release = vi.fn();
  let changed = () => {};
  const service = {
    liveContext: vi.fn(async () => ({ portfolio: { id: 'owned', revision: 0 }, instruments: [] })),
    currentQuotes: vi.fn(async () => []),
    valuationState: vi.fn(async () => ({ valuation: v, revision: 0 })),
    display: vi.fn(async () =>
      displayValuation(v, 'INR', {
        rate: '1',
        rateDate: '2026-10-27',
        asOf: '2026-10-27T00:00:00.000Z',
        source: 'identity',
        reference: 'INR/INR',
        status: 'fresh',
      }),
    ),
    liveFeed: {
      subscribe: vi.fn((_instruments: unknown, listener: () => void) => {
        changed = listener;
        return release;
      }),
      statesFor: vi.fn(() => [{ provider: 'coinbase', status: 'live', reason: null }]),
    },
  };
  const authenticate = vi.fn(async () => identity);
  const open = async (reply = new Reply()) => {
    await streamPortfolio(
      {} as Request,
      reply as unknown as Response,
      service as unknown as DomainService,
      authenticate,
      'owned',
      'INR',
      [],
    );
    return reply;
  };
  return { service, authenticate, release, open, changed: () => changed(), v };
}
it('uses one owned snapshot and accepted quote set, sends no-store SSE and coalesces callbacks without financial writes', async () => {
  vi.useFakeTimers();
  const t = setup(),
    res = await t.open();
  expect(res.headers['Content-Type']).toContain('text/event-stream');
  expect(res.headers['Cache-Control']).toContain('no-store');
  expect(res.frames[0]).toContain('event: snapshot');
  expect(res.frames[0]).toContain('"portfolioId":"owned"');
  expect(t.service.valuationState).toHaveBeenCalledWith(expect.anything(), 'owned', []);
  t.changed();
  t.changed();
  t.changed();
  await vi.advanceTimersByTimeAsync(1000);
  expect(t.service.valuationState).toHaveBeenCalledTimes(2);
  res.end();
  expect(t.release).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(5000);
  expect(t.service.valuationState).toHaveBeenCalledTimes(2);
});
it('caps concurrent owned connections and releases capacity on disconnect', async () => {
  const t = setup();
  const replies = [await t.open(), await t.open(), await t.open()];
  await expect(t.open()).rejects.toMatchObject({ status: 429 });
  replies[0]!.end();
  const next = await t.open();
  next.end();
});
it('revalidates sessions, sanitizes failures and bounds connection lifetime', async () => {
  vi.useFakeTimers();
  const t = setup(),
    res = await t.open();
  t.authenticate.mockRejectedValueOnce(new Error('private credential must not leak'));
  await vi.advanceTimersByTimeAsync(16000);
  expect(res.ended).toBe(true);
  expect(res.frames.join('')).toContain('event: unavailable');
  expect(res.frames.join('')).not.toContain('private credential');
  const next = setup(),
    reply = await next.open();
  await vi.advanceTimersByTimeAsync(4 * 60 * 1000);
  expect(reply.ended).toBe(true);
});
it('closes unsupported, oversized, blocked and backpressured streams without leaking subscriptions', async () => {
  const no = setup();
  no.service.liveFeed.statesFor.mockReturnValue([]);
  expect((await no.open()).ended).toBe(true);
  const capacity = setup();
  capacity.service.liveFeed.subscribe.mockImplementation(() => {
    throw new Error('secret upstream capacity');
  });
  const c = await capacity.open();
  expect(c.ended).toBe(true);
  expect(c.frames.join('')).not.toContain('secret upstream');
  const pressure = setup(),
    res = new Reply();
  res.accept = false;
  await pressure.open(res);
  expect(res.ended).toBe(true);
  expect(pressure.release).toHaveBeenCalledOnce();
  const huge = setup();
  huge.v.movementLabel = 'x'.repeat(2 * 1024 * 1024);
  expect((await huge.open()).ended).toBe(true);
});
it('refreshes the owned subscription when the financial revision changes', async () => {
  vi.useFakeTimers();
  const t = setup();
  await t.open();
  t.service.valuationState.mockResolvedValue({ valuation: t.v, revision: 1 });
  t.service.liveContext.mockResolvedValue({
    portfolio: { id: 'owned', revision: 1 },
    instruments: [],
  });
  t.changed();
  await vi.advanceTimersByTimeAsync(6000);
  expect(t.service.liveFeed.subscribe.mock.calls.length).toBeGreaterThan(1);
  expect(t.release).toHaveBeenCalled();
});
