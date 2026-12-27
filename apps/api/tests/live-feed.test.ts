import { afterEach, describe, it, expect, vi } from 'vitest';
import { Buffer } from 'node:buffer';
import { LiveFeed } from '../src/providers/live-feed.ts';
import { decodeLtpc } from '../src/providers/ltpc-wire.ts';
import { ProviderTransport } from '../src/providers/transport.ts';
import { parseEnv } from '../src/config/env.ts';
import { instrumentMaster } from '../src/models/instrument-master.ts';
import type { Quote } from '@folio/shared';
const now = new Date('2026-10-27T10:00:00.000Z');
const env = parseEnv({
  NODE_ENV: 'test',
  MONGODB_URI: 'mongodb://localhost/folio_live_test',
  REDIS_URL: 'redis://localhost',
  WEB_ORIGIN: 'http://localhost:5173',
  COINBASE_LOCAL_MARKET_DATA: 'true',
});
const btc = instrumentMaster.find((i) => i.id === 'BTC:CRYPTO')!,
  eth = instrumentMaster.find((i) => i.id === 'ETH:CRYPTO')!,
  tcs = instrumentMaster.find((i) => i.id === 'TCS:NSE')!;
class Socket extends EventTarget {
  readyState = 0;
  binaryType = '';
  sent: unknown[] = [];
  open() {
    this.readyState = 1;
    this.dispatchEvent(new Event('open'));
  }
  send(value: unknown) {
    this.sent.push(value);
  }
  close() {
    if (this.readyState === 3) return;
    this.readyState = 3;
    this.dispatchEvent(new Event('close'));
  }
  error() {
    this.dispatchEvent(new Event('error'));
  }
  message(data: unknown) {
    this.dispatchEvent(new MessageEvent('message', { data }));
  }
}
const hubs: LiveFeed[] = [];
function setup(config = env, transport = new ProviderTransport()) {
  const sockets: Socket[] = [],
    urls: string[] = [];
  const hub = new LiveFeed(
    config,
    transport,
    (url) => {
      urls.push(url);
      const s = new Socket();
      sockets.push(s);
      return s as unknown as WebSocket;
    },
    () => now,
  );
  hubs.push(hub);
  return { hub, sockets, urls };
}
afterEach(() => {
  for (const h of hubs) h.close();
  hubs.length = 0;
  vi.useRealTimers();
});
const tick = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({
    type: 'ticker',
    product_id: 'BTC-USD',
    price: '100.25',
    open_24h: '90',
    sequence: 1,
    time: now.toISOString(),
    ...overrides,
  });
function varint(value: bigint) {
  const bytes: number[] = [];
  do {
    let b = Number(value & 127n);
    value >>= 7n;
    if (value) b |= 128;
    bytes.push(b);
  } while (value);
  return Buffer.from(bytes);
}
const bytes = (tag: number, value: Buffer) =>
  Buffer.concat([varint(BigInt(tag * 8 + 2)), varint(BigInt(value.length)), value]);
const integer = (tag: number, value: bigint) =>
  Buffer.concat([varint(BigInt(tag * 8)), varint(value)]);
function double(tag: number, value: number) {
  const b = Buffer.alloc(8);
  b.writeDoubleLE(value);
  return Buffer.concat([varint(BigInt(tag * 8 + 1)), b]);
}
const ltpc = (price = 123.5, time = BigInt(now.getTime()), close = 120) =>
  Buffer.concat([double(1, price), integer(2, time), double(4, close)]);
const entry = (key = 'NSE_EQ|INE467B01029', body = ltpc()) =>
  bytes(2, Buffer.concat([bytes(1, Buffer.from(key)), bytes(2, bytes(1, body))]));
describe('official LTPC wire boundary', () => {
  it('decodes only LTPC fields, preserves decimal prices, ignores indicative/full metadata and allows unknown fields', () => {
    const wire = Buffer.concat([
      integer(1, 1n),
      entry(),
      integer(3, BigInt(now.getTime())),
      bytes(4, Buffer.alloc(0)),
    ]);
    expect(decodeLtpc(wire)).toEqual([
      { key: 'NSE_EQ|INE467B01029', price: '123.5', time: String(now.getTime()), reference: '120' },
    ]);
    const noReference = Buffer.concat([
      double(1, 0),
      integer(2, BigInt(now.getTime())),
      bytes(5, double(1, 999)),
    ]);
    expect(decodeLtpc(entry('key', noReference))[0]).toMatchObject({ price: '0', reference: null });
    expect(
      decodeLtpc(
        bytes(
          2,
          Buffer.concat([bytes(1, Buffer.from('full')), bytes(2, bytes(2, Buffer.alloc(0)))]),
        ),
      ),
    ).toEqual([]);
    expect(decodeLtpc(Buffer.concat([Buffer.from([0x0d, 0, 0, 0, 0]), entry()]))).toHaveLength(1);
  });
  it('rejects oversized, truncated, duplicate, invalid-wire, invalid-number and ambiguous messages', () => {
    for (const value of [
      Buffer.alloc(0),
      Buffer.alloc(2 * 1024 * 1024 + 1),
      Buffer.from([0x80]),
      Buffer.from([0]),
      Buffer.from([0x0b]),
      Buffer.from([0x09, 0]),
      Buffer.from([0x0a, 0x7f]),
      Buffer.from(Array(11).fill(255)),
      Buffer.concat([entry(), entry()]),
      entry('x', Buffer.concat([ltpc(), double(1, 99)])),
      entry('x', ltpc(NaN)),
      entry('x', ltpc(-1)),
      entry('x', ltpc(1, 0n)),
      entry('x', ltpc(1, 8640000000000001n)),
      entry('x', double(1, 1)),
      bytes(2, integer(1, 1n)),
      entry('x'.repeat(101)),
      bytes(2, Buffer.concat([bytes(1, Buffer.from('x')), integer(2, 1n)])),
      Buffer.concat(Array.from({ length: 513 }, () => integer(1, 1n))),
      Buffer.concat([integer(536870912, 1n), entry()]),
    ])
      expect(() => decodeLtpc(value)).toThrow();
  });
  it('bounds repeated entries and noncanonical uint64 values', () => {
    expect(() =>
      decodeLtpc(Buffer.concat(Array.from({ length: 101 }, (_, i) => entry('k' + i)))),
    ).toThrow();
    expect(() => decodeLtpc(Buffer.from([0x08, ...Array(9).fill(255), 2]))).toThrow();
  });
});
describe('bounded local upstream connections', () => {
  it('shares subscriptions, sends real ticker subscriptions, validates provenance and releases the final reference', () => {
    const { hub, sockets, urls } = setup(),
      changed = vi.fn();
    const release = hub.subscribe([btc], changed),
      second = hub.subscribe([btc], () => {});
    expect(sockets).toHaveLength(1);
    expect(urls).toEqual(['wss://ws-feed.exchange.coinbase.com']);
    const s = sockets[0]!;
    s.open();
    expect(JSON.parse(String(s.sent[0]))).toEqual({
      type: 'subscribe',
      product_ids: ['BTC-USD'],
      channels: ['ticker', 'heartbeat'],
    });
    s.message(tick());
    expect(hub.merge([btc], [])[0]).toMatchObject({
      price: '100.25',
      referencePrice: '90',
      referencePeriod: 'rolling-24h',
      currency: 'USD',
      fixture: false,
      asOf: now.toISOString(),
      status: 'fresh',
    });
    expect(hub.statesFor([btc])[0]?.status).toBe('live');
    expect(changed).toHaveBeenCalled();
    release();
    release();
    expect(s.readyState).toBe(1);
    second();
    expect(s.readyState).toBe(3);
    expect(hub.merge([btc], [])).toEqual([]);
  });
  it('rejects unknown instruments, future/older ticks, duplicate sequences and malformed observations without losing the last valid value', () => {
    const { hub, sockets } = setup();
    hub.subscribe([btc], () => {});
    const s = sockets[0]!;
    s.open();
    s.message(tick());
    s.message(tick({ product_id: 'ETH-USD', sequence: 2, price: '999' }));
    s.message(tick({ sequence: 1, price: '999' }));
    s.message(tick({ sequence: 2, time: '2026-10-28T00:00:00.000Z', price: '999' }));
    s.message(tick({ sequence: 2, time: '2026-10-26T00:00:00.000Z', price: '999' }));
    s.message(tick({ sequence: 2, price: '101.05' }));
    expect(hub.merge([btc], [])[0]?.price).toBe('101.05');
    s.message(tick({ sequence: 3, price: '-1' }));
    expect(hub.merge([btc], [])[0]).toMatchObject({ price: '101.05', status: 'stale' });
  });
  it('retains newer REST observations and does not treat missing as zero', () => {
    const { hub, sockets } = setup();
    hub.subscribe([btc], () => {});
    sockets[0]!.open();
    sockets[0]!.message(tick({ time: '2026-10-27T09:59:00.000Z' }));
    const newer: Quote = {
      instrumentId: btc.id,
      currency: 'USD',
      price: '102',
      referencePrice: null,
      referencePeriod: 'rolling-24h',
      source: 'Verified REST test boundary',
      asOf: now.toISOString(),
      status: 'fresh',
      fixture: false,
    };
    expect(hub.merge([btc, eth], [newer])).toEqual([newer]);
  });
  it('fences a replaced connection and handles heartbeat, unknown/oversized payloads and malformed JSON', () => {
    const { hub, sockets } = setup();
    hub.subscribe([btc], () => {});
    const old = sockets[0]!;
    old.open();
    hub.subscribe([eth], () => {});
    const current = sockets[1]!;
    current.open();
    old.message(tick());
    expect(hub.merge([btc], [])).toEqual([]);
    current.message('{}');
    current.message(JSON.stringify({ type: 'heartbeat' }));
    current.message(' '.repeat(131073));
    current.message(new ArrayBuffer(2));
    expect(hub.merge([btc], [])).toEqual([]);
    current.message('{invalid');
    expect(hub.statesFor([btc])[0]?.status).toBe('reconnecting');
  });
  it('fails closed in demo, fixture, production, non-local and disabled configurations', () => {
    for (const config of [
      { ...env, DEMO_MODE: true },
      { ...env, LOCAL_FIXTURE_MODE: true },
      { ...env, NODE_ENV: 'production' as const },
      { ...env, WEB_ORIGIN: 'https://example.com' },
      { ...env, COINBASE_LOCAL_MARKET_DATA: false },
    ]) {
      const { hub, sockets } = setup(config);
      hub.subscribe([btc], () => {});
      expect(sockets).toHaveLength(0);
      expect(hub.statesFor([btc])).toEqual([]);
    }
  });
  it('retries with bounded backoff, exhausts safely and times out unopened sockets', async () => {
    vi.useFakeTimers();
    const { hub, sockets } = setup();
    hub.subscribe([btc], () => {});
    for (let i = 0; i < 9; i++) {
      const s = sockets.at(-1)!;
      s.open();
      s.error();
      if (i < 8) await vi.advanceTimersByTimeAsync(Math.min(30000, 1000 * 2 ** i));
    }
    expect(hub.statesFor([btc])[0]?.status).toBe('unavailable');
    expect(sockets.length).toBe(9);
    const timeout = setup();
    timeout.hub.subscribe([btc], () => {});
    await vi.advanceTimersByTimeAsync(15000);
    expect(timeout.hub.statesFor([btc])[0]?.status).toBe('reconnecting');
  });
  it('bounds unique subscriptions and prevents unsupported provider activation', () => {
    const { hub, sockets } = setup();
    expect(() =>
      hub.subscribe(
        Array.from({ length: 101 }, (_, i) => ({
          ...btc,
          id: 'C' + i + ':CRYPTO',
          symbol: 'C' + i,
          provider: 'coinbase',
          providerId: 'C' + i + '-USD',
          metadataSource: 'Coinbase products + currencies · test',
        })),
        () => {},
      ),
    ).toThrow();
    expect(sockets).toHaveLength(0);
    hub.subscribe([{ ...btc, providerId: 'arbitrary' }], () => {});
    expect(sockets).toHaveLength(0);
  });
  it('authorizes the Upstox socket server-side, sends binary LTPC requests and decodes actual wire types', async () => {
    const transport = new ProviderTransport(
      async () =>
        new Response(
          JSON.stringify({
            status: 'success',
            data: {
              authorized_redirect_uri:
                'wss://feed.upstox.com/market-data-feeder/v3/upstox-developer-api/feeds?code=test-only',
            },
          }),
        ),
    );
    const { hub, sockets } = setup({ ...env, UPSTOX_ANALYTICS_TOKEN: 'test-only' }, transport);
    hub.subscribe([tcs], () => {});
    await vi.waitFor(() => expect(sockets).toHaveLength(1));
    const s = sockets[0]!;
    s.open();
    expect(s.sent[0]).toBeInstanceOf(Uint8Array);
    const wire = entry();
    s.message(wire.buffer.slice(wire.byteOffset, wire.byteOffset + wire.byteLength));
    expect(hub.merge([tcs], [])[0]).toMatchObject({
      price: '123.5',
      referencePrice: '120',
      fixture: false,
    });
  });
  it('rejects unauthorized redirect hosts, credentials, ports and paths with safe errors', async () => {
    for (const address of [
      'ws://feed.upstox.com/path',
      'wss://evil.example.com/market-data-feeder/v3/upstox-developer-api/feeds',
      'wss://u:p@feed.upstox.com/market-data-feeder/v3/upstox-developer-api/feeds',
      'wss://feed.upstox.com:444/market-data-feeder/v3/upstox-developer-api/feeds',
      'wss://feed.upstox.com/wrong',
    ]) {
      const transport = new ProviderTransport(
        async () =>
          new Response(
            JSON.stringify({ status: 'success', data: { authorized_redirect_uri: address } }),
          ),
      );
      const { hub, sockets } = setup({ ...env, UPSTOX_ANALYTICS_TOKEN: 'test-only' }, transport);
      hub.subscribe([tcs], () => {});
      await vi.waitFor(() => expect(hub.statesFor([tcs])[0]?.status).toBe('reconnecting'));
      expect(sockets).toHaveLength(0);
      expect(JSON.stringify(hub.statesFor([tcs]))).not.toContain(address);
    }
  });
});
