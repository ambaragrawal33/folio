import { Buffer } from 'node:buffer';
import { exactPrice } from './exact.ts';
// Bounded LTPC-only reader for the official Upstox V3 schema retrieved 2026-10-27:
// https://assets.upstox.com/feed/market-data-feed/v3/MarketDataFeed.proto
// FeedResponse.feeds=2; map entry key=1/value=2; Feed.ltpc=1;
// LTPC ltp=1(double), ltt=2(int64 milliseconds), cp=4(double).
// Full feeds, indicative equilibrium prices and unknown fields are never prices.
type Field = { tag: number; value: Buffer | bigint };
function fields(bytes: Buffer): Field[] {
  const result: Field[] = [];
  let offset = 0;
  const varint = () => {
    let value = 0n;
    for (let n = 0; n < 10; n++) {
      if (offset >= bytes.length) throw new Error('Truncated protobuf');
      const byte = bytes[offset++]!;
      if (n === 9 && byte > 1) throw new Error('Invalid uint64');
      value |= BigInt(byte & 127) << BigInt(n * 7);
      if (!(byte & 128)) return value;
    }
    throw new Error('Invalid varint');
  };
  while (offset < bytes.length) {
    if (result.length >= 512) throw new Error('Too many fields');
    const key = varint(),
      tag = Number(key >> 3n),
      wire = Number(key & 7n);
    if (tag < 1 || tag > 536870911) throw new Error('Invalid field');
    if (wire === 0) result.push({ tag, value: varint() });
    else {
      const size = wire === 1 ? 8 : wire === 5 ? 4 : wire === 2 ? Number(varint()) : -1;
      if (!Number.isSafeInteger(size) || size < 0 || size > bytes.length - offset)
        throw new Error('Invalid length');
      result.push({ tag, value: bytes.subarray(offset, offset + size) });
      offset += size;
    }
  }
  return result;
}
function one(rows: Field[], tag: number) {
  const matches = rows.filter((f) => f.tag === tag);
  if (matches.length > 1) throw new Error('Ambiguous field');
  return matches[0]?.value;
}
const message = (v: Buffer | bigint | undefined) => {
  if (!Buffer.isBuffer(v)) throw new Error('Expected message');
  return fields(v);
};
function price(v: Buffer | bigint | undefined) {
  if (!Buffer.isBuffer(v) || v.length !== 8) throw new Error('Expected double');
  // Provider binary64 decoding only, never JS financial arithmetic. Normalize the
  // supplied double's shortest round-trip decimal at the adapter boundary.
  return exactPrice(v.readDoubleLE().toString());
}
export function decodeLtpc(bytes: Uint8Array) {
  if (!bytes.byteLength || bytes.byteLength > 2 * 1024 * 1024)
    throw new Error('Invalid frame size');
  const result: { key: string; price: string; time: string; reference: string | null }[] = [];
  const seen = new Set<string>();
  for (const entry of fields(Buffer.from(bytes)).filter((f) => f.tag === 2)) {
    if (result.length >= 100) throw new Error('Too many instruments');
    const row = message(entry.value),
      keyBytes = one(row, 1);
    if (!Buffer.isBuffer(keyBytes) || keyBytes.length > 100) throw new Error('Invalid key');
    const key = keyBytes.toString('utf8');
    if (seen.has(key)) throw new Error('Duplicate instrument');
    seen.add(key);
    const feed = message(one(row, 2)),
      ltpc = one(feed, 1);
    if (ltpc === undefined) continue;
    const tick = message(ltpc),
      time = one(tick, 2),
      close = one(tick, 4);
    if (typeof time !== 'bigint' || time <= 0n || time > 8640000000000000n)
      throw new Error('Invalid time');
    result.push({
      key,
      price: price(one(tick, 1)),
      time: time.toString(),
      reference: close === undefined ? null : price(close),
    });
  }
  return result;
}
