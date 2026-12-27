import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { Quote } from '@folio/shared';
import type { Instrument, LiveSnapshot } from '@folio/shared';
import type { Env } from '../config/env.ts';
import { ProviderTransport } from './transport.ts';
import { parseExact, exactPrice } from './exact.ts';
import { coinbaseIdentity } from './coinbase.ts';
import { upstoxIdentity } from './upstox.ts';
import { quoteFreshness } from './calendars.ts';
import { decodeLtpc } from './ltpc-wire.ts';
type Provider = 'coinbase' | 'upstox';
type State = LiveSnapshot['providers'][number];
type SocketFactory = (url: string) => WebSocket;
const ticker = z.object({
  type: z.literal('ticker'),
  product_id: z.string(),
  price: z.string(),
  open_24h: z.string().optional(),
  time: z.iso.datetime({ offset: true }),
  sequence: z.string().regex(/^\d{1,30}$/),
});
const authorized = z.object({
  status: z.literal('success'),
  data: z.object({ authorized_redirect_uri: z.string().url() }),
});
export class LiveFeed {
  private readonly refs = new Map<string, { instrument: Instrument; count: number }>();
  private readonly values = new Map<string, z.infer<typeof Quote>>();
  private readonly sequences = new Map<string, bigint>();
  private readonly listeners = new Set<() => void>();
  private readonly states = new Map<Provider, State>();
  private readonly sockets = new Map<Provider, WebSocket>();
  private readonly signatures = new Map<Provider, string>();
  private readonly generations = new Map<Provider, number>();
  private readonly attempts = new Map<Provider, number>();
  private readonly timers = new Map<Provider, ReturnType<typeof setTimeout>>();
  private readonly env: Env;
  private readonly transport: ProviderTransport;
  private readonly socket: SocketFactory;
  private readonly now: () => Date;
  constructor(
    env: Env,
    transport = new ProviderTransport(),
    socket: SocketFactory = (url) => new WebSocket(url),
    now = () => new Date(),
  ) {
    this.env = env;
    this.transport = transport;
    this.socket = socket;
    this.now = now;
  }
  private provider(i: Instrument): Provider | null {
    if (
      this.env.NODE_ENV === 'production' ||
      this.env.DEMO_MODE ||
      this.env.LOCAL_FIXTURE_MODE ||
      !['localhost', '127.0.0.1'].includes(new URL(this.env.WEB_ORIGIN).hostname)
    )
      return null;
    if (this.env.COINBASE_LOCAL_MARKET_DATA && coinbaseIdentity(i)) return 'coinbase';
    if (this.env.UPSTOX_ANALYTICS_TOKEN && upstoxIdentity(i)) return 'upstox';
    return null;
  }
  private status(provider: Provider, status: State['status'], reason: string | null = null) {
    this.states.set(provider, { provider, status, reason });
    this.changed();
  }
  private changed() {
    for (const listener of this.listeners) listener();
  }
  subscribe(instruments: readonly Instrument[], listener: () => void) {
    const eligible = instruments.filter((i) => this.provider(i));
    const incoming = new Set([...this.refs.keys(), ...eligible.map((i) => i.id)]);
    if (incoming.size > 100) throw new Error('Live subscription limit');
    for (const i of eligible)
      this.refs.set(i.id, { instrument: i, count: (this.refs.get(i.id)?.count ?? 0) + 1 });
    this.listeners.add(listener);
    for (const p of ['coinbase', 'upstox'] as const) void this.sync(p);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.listeners.delete(listener);
      for (const i of eligible) {
        const ref = this.refs.get(i.id);
        if (!ref) continue;
        if (ref.count > 1) ref.count--;
        else {
          this.refs.delete(i.id);
          this.values.delete(i.id);
          this.sequences.delete(i.id);
        }
      }
      for (const p of ['coinbase', 'upstox'] as const) void this.sync(p);
    };
  }
  statesFor(instruments: readonly Instrument[]) {
    const providers = new Set(
      instruments.map((i) => this.provider(i)).filter((p): p is Provider => p !== null),
    );
    return [...providers].map(
      (p) => this.states.get(p) ?? { provider: p, status: 'connecting' as const, reason: null },
    );
  }
  merge(instruments: readonly Instrument[], original: readonly z.infer<typeof Quote>[]) {
    const result = new Map(original.map((q) => [q.instrumentId, q]));
    for (const i of instruments) {
      const current = this.values.get(i.id),
        provider = this.provider(i),
        previous = result.get(i.id);
      if (!current || !provider || (previous && previous.asOf > current.asOf)) continue;
      result.set(i.id, {
        ...current,
        status:
          this.states.get(provider)?.status === 'live'
            ? quoteFreshness(i, new Date(current.asOf), this.now())
            : 'stale',
      });
    }
    return [...result.values()];
  }
  private accept(
    i: Instrument,
    value: { price: string; time: string; reference: string | null; sequence?: string },
    provider: Provider,
  ) {
    const date = new Date(value.time);
    if (!Number.isFinite(date.getTime()) || date > this.now()) return;
    const prior = this.values.get(i.id);
    if (prior && prior.asOf > date.toISOString()) return;
    if (value.sequence) {
      const sequence = BigInt(value.sequence),
        last = this.sequences.get(i.id);
      if (last !== undefined && sequence <= last) return;
    }
    const parsed = Quote.safeParse({
      instrumentId: i.id,
      currency: i.currency,
      price: exactPrice(value.price),
      referencePrice: value.reference === null ? null : exactPrice(value.reference),
      referencePeriod: provider === 'coinbase' ? 'rolling-24h' : 'previous-close',
      source:
        provider === 'coinbase'
          ? 'Coinbase Exchange · live local market data'
          : 'Upstox · live local market data',
      asOf: date.toISOString(),
      status: quoteFreshness(i, date, this.now()),
      fixture: false,
    });
    if (!parsed.success) return;
    if (value.sequence) this.sequences.set(i.id, BigInt(value.sequence));
    this.values.set(i.id, parsed.data);
    this.attempts.set(provider, 0);
    this.status(provider, 'live');
  }
  private members(provider: Provider) {
    return [...this.refs.values()]
      .map((r) => r.instrument)
      .filter((i) => this.provider(i) === provider);
  }
  private async sync(provider: Provider, retry = false) {
    const instruments = this.members(provider),
      signature = instruments
        .map((i) => i.id)
        .sort()
        .join(',');
    if (!retry && this.signatures.get(provider) === signature) return;
    this.signatures.set(provider, signature);
    const generation = (this.generations.get(provider) ?? 0) + 1;
    this.generations.set(provider, generation);
    const timer = this.timers.get(provider);
    if (timer) clearTimeout(timer);
    this.timers.delete(provider);
    this.sockets.get(provider)?.close();
    this.sockets.delete(provider);
    if (!instruments.length) {
      this.attempts.set(provider, 0);
      this.status(provider, 'idle');
      return;
    }
    this.status(provider, retry ? 'reconnecting' : 'connecting');
    try {
      let url = 'wss://ws-feed.exchange.coinbase.com';
      if (provider === 'upstox') {
        const response = authorized.parse(
          parseExact(
            await this.transport.text('https://api.upstox.com/v3/feed/market-data-feed/authorize', {
              Authorization: 'Bearer ' + this.env.UPSTOX_ANALYTICS_TOKEN,
              Accept: 'application/json',
            }),
          ),
        );
        const address = new URL(response.data.authorized_redirect_uri);
        if (
          address.protocol !== 'wss:' ||
          !/^[a-z0-9-]+\.upstox\.com$/i.test(address.hostname) ||
          address.port ||
          address.username ||
          address.password ||
          address.pathname !== '/market-data-feeder/v3/upstox-developer-api/feeds'
        )
          throw new Error('Rejected upstream address');
        url = address.toString();
      }
      if (this.generations.get(provider) !== generation) return;
      const socket = this.socket(url);
      socket.binaryType = 'arraybuffer';
      this.sockets.set(provider, socket);
      let lastMessage = this.now().getTime();
      let failed = false;
      const fail = () => {
        if (failed || this.generations.get(provider) !== generation || this.timers.has(provider))
          return;
        failed = true;
        socket.close();
        this.reconnect(provider, generation);
      };
      const watchdog = setInterval(() => {
        if (
          socket.readyState === WebSocket.CONNECTING ||
          (provider === 'coinbase' && this.now().getTime() - lastMessage > 45000)
        )
          fail();
      }, 15000);
      watchdog.unref();
      socket.addEventListener('open', () => {
        if (this.generations.get(provider) !== generation) {
          socket.close();
          return;
        }
        const keys = instruments.map((i) =>
          provider === 'coinbase' ? coinbaseIdentity(i)! : upstoxIdentity(i)!,
        );
        if (provider === 'coinbase')
          socket.send(
            JSON.stringify({
              type: 'subscribe',
              product_ids: keys,
              channels: ['ticker', 'heartbeat'],
            }),
          );
        else
          socket.send(
            new TextEncoder().encode(
              JSON.stringify({
                guid: randomUUID(),
                method: 'sub',
                data: { mode: 'ltpc', instrumentKeys: keys },
              }),
            ),
          );
      });
      socket.addEventListener('message', (event) => {
        if (this.generations.get(provider) !== generation) return;
        try {
          const raw: unknown = event.data;
          lastMessage = this.now().getTime();
          if (provider === 'coinbase') {
            if (typeof raw !== 'string' || raw.length > 131072) return;
            const message = parseExact(raw);
            if (
              message &&
              typeof message === 'object' &&
              'type' in message &&
              message.type === 'error'
            ) {
              fail();
              return;
            }
            const parsed = ticker.safeParse(message);
            if (!parsed.success) return;
            const i = instruments.find((i) => coinbaseIdentity(i) === parsed.data.product_id);
            if (!i) return;
            this.accept(
              i,
              {
                price: parsed.data.price,
                time: parsed.data.time,
                reference: parsed.data.open_24h ?? null,
                sequence: parsed.data.sequence,
              },
              provider,
            );
          } else {
            if (!(raw instanceof ArrayBuffer)) return;
            for (const tick of decodeLtpc(new Uint8Array(raw))) {
              const i = instruments.find((i) => upstoxIdentity(i) === tick.key);
              if (!i) continue;
              this.accept(
                i,
                {
                  price: tick.price,
                  time: new Date(Number(tick.time)).toISOString(),
                  reference: tick.reference,
                },
                provider,
              );
            }
          }
        } catch {
          fail(); /* Invalid frames never replace the last accepted observation. */
        }
      });
      socket.addEventListener('error', fail);
      socket.addEventListener('close', () => {
        clearInterval(watchdog);
        fail();
      });
    } catch {
      this.reconnect(provider, generation);
    }
  }
  private reconnect(provider: Provider, generation: number) {
    if (this.generations.get(provider) !== generation || this.timers.has(provider)) return;
    const attempts = (this.attempts.get(provider) ?? 0) + 1;
    this.attempts.set(provider, attempts);
    if (attempts > 8) {
      this.status(provider, 'unavailable', 'Live feed unavailable. Retry the connection.');
      return;
    }
    this.status(provider, 'reconnecting', 'Live feed interrupted. Reconnecting.');
    const timer = setTimeout(
      () => {
        this.timers.delete(provider);
        void this.sync(provider, true);
      },
      Math.min(30000, 1000 * 2 ** (attempts - 1)),
    );
    timer.unref();
    this.timers.set(provider, timer);
  }
  close() {
    this.refs.clear();
    for (const p of ['coinbase', 'upstox'] as const) {
      this.signatures.delete(p);
      void this.sync(p);
    }
    this.values.clear();
    this.listeners.clear();
    this.sequences.clear();
  }
}
