import { randomBytes } from 'node:crypto';
import { Redis } from 'ioredis';
import { beforeAll, beforeEach, afterAll, describe, it, expect, vi } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import request from 'supertest';
import { NewsQuery, EconomicQuery } from '@folio/shared';
import { syntheticEconomic } from '../src/news/economic.ts';
import { parseEnv } from '../src/config/env.ts';
import { AuthService } from '../src/services/auth.ts';
import { DomainService } from '../src/services/domain.ts';
import { PasswordAuthProvider } from '../src/providers/password-auth.ts';
import { LocalFixtureMarketGateway } from '../src/providers/local-fixture.ts';
import { instrumentMaster } from '../src/models/instrument-master.ts';
import { NewsService } from '../src/news/service.ts';
import type { FeedProvider } from '../src/news/providers.ts';
import { createApp } from '../src/app.ts';
import { createLogger } from '../src/config/logger.ts';
import { MemoryCache } from '../src/services/cache.ts';
import { emptyStats } from '../src/jobs/models.ts';
import { JobService, BullMQJobRunner } from '../src/jobs/runner.ts';
import { ObservedMarketGateway } from '../src/jobs/observations.ts';
import { Lease } from '../src/jobs/lease.ts';
let now = new Date('2026-10-11T10:00:00Z');
const clock = () => new Date(now);
const database = 'folio_local_fixture_test_' + randomBytes(8).toString('hex');
const env = parseEnv({
  NODE_ENV: 'test',
  LOCAL_FIXTURE_MODE: 'true',
  LOCAL_JOBS_ENABLED: 'true',
  CACHE_NAMESPACE: 'folio:local-fixture',
  MONGODB_URI: 'mongodb://127.0.0.1/' + database,
  REDIS_URL: 'redis://127.0.0.1/1',
  WEB_ORIGIN: 'http://localhost:5190',
});
const password = 'Explicit news integration test passphrase!';
let repl: MongoMemoryReplSet | undefined,
  connection: mongoose.Connection,
  auth: AuthService,
  domain: DomainService,
  news: NewsService,
  passwordHash: string;
const feed = (
  headlines = [
    'Apple Inc. and Microsoft announce a synthetic update',
    'NSE:TCS publishes a synthetic update',
    'Bitcoin synthetic update',
    'General synthetic market bulletin',
  ],
) =>
  '<rss version="2.0"><channel><title>Explicit synthetic integration fixture</title>' +
  headlines
    .map(
      (headline, i) =>
        '<item><title>' +
        headline +
        '</title><link>https://example.test/article/' +
        i +
        '</link><pubDate>Sun, 11 Oct 2026 09:00:00 GMT</pubDate><description>Explicit test snippet; not live news.</description></item>',
    )
    .join('') +
  '</channel></rss>';
let body = feed(),
  status: 200 | 304 = 200;
const read = vi.fn<FeedProvider['read']>(async () => ({
  status,
  xml: status === 200 ? body : null,
  etag: '"fixture-tag"',
  modified: null,
}));
const provider: FeedProvider = {
  id: 'local-fixture',
  name: 'Explicit synthetic test publisher',
  enabled: true,
  fixture: true,
  reason: null,
  read,
};
const guard = async () => {};
const signal = () => new AbortController().signal;
beforeAll(async () => {
  const uri = process.env['FOLIO_TEST_MONGODB_URI'];
  if (!uri)
    repl = await MongoMemoryReplSet.create({
      binary: { version: '8.2.12' },
      replSet: { count: 1 },
    });
  connection = await mongoose
    .createConnection(uri ?? repl!.getUri(), { dbName: database })
    .asPromise();
  const passwords = new PasswordAuthProvider();
  auth = new AuthService(connection, env, passwords, { send: async () => {} }, clock);
  await auth.initialize();
  passwordHash = await passwords.hash(password);
  domain = new DomainService(auth, new LocalFixtureMarketGateway(env), clock);
  await domain.initialize(instrumentMaster);
  news = new NewsService(env, domain, [provider], clock);
  await news.initialize();
});
beforeEach(async () => {
  now = new Date('2026-10-11T10:00:00Z');
  body = feed();
  status = 200;
  read.mockClear();
  read.mockImplementation(async () => ({
    status,
    xml: status === 200 ? body : null,
    etag: '"fixture-tag"',
    modified: null,
  }));
  for (const model of Object.values(auth.models)) await model.deleteMany({});
  await domain.models.Economic.collection.deleteMany({});
  await domain.models.Void.collection.deleteMany({});
  await domain.models.Projection.deleteMany({});
  await domain.models.Portfolio.deleteMany({});
  await news.models.Article.deleteMany({});
  await news.models.Source.deleteMany({});
  await news.models.Release.deleteMany({});
});
afterAll(async () => {
  await connection?.dropDatabase();
  await connection?.close();
  await repl?.stop();
});
async function user(name = 'Alice') {
  const row = await auth.models.User.create({
    name,
    email: name.toLowerCase() + '@example.test',
    passwordHash,
    emailVerifiedAt: clock(),
  });
  const login = await auth.login(
      { email: row.email, password },
      { ip: 'news-test', userAgent: 'news-test' },
    ),
    identity = await auth.authenticate(login.response.accessToken),
    portfolio = await domain.createDefault(identity);
  return { identity, portfolio, token: login.response.accessToken };
}
async function buy(u: Awaited<ReturnType<typeof user>>, instrumentId: string) {
  return domain.append(
    u.identity,
    u.portfolio.id,
    {
      type: 'BUY',
      instrumentId,
      quantity: '1',
      price: '10',
      fees: '0',
      effectiveAt: '2026-01-05T15:00:00.000Z',
      tradingDate: '2026-01-05',
    },
    randomBytes(12).toString('hex'),
  );
}
const app = (cache = new MemoryCache(), selectedNews = news) =>
  createApp(
    env,
    { probe: async () => ({ mongo: true, redis: true }), close: async () => {} },
    createLogger('silent'),
    undefined,
    { service: auth, domain, news: selectedNews, cache },
  );
describe('filtered news and separate economic observations', () => {
  const economicProvider = (kind: 'cpi' | 'payroll' | 'unemployment'): FeedProvider => ({
    ...provider,
    id:
      kind === 'cpi'
        ? 'bls-cpi-data'
        : kind === 'payroll'
          ? 'bls-payroll-data'
          : 'bls-unemployment-data',
    economic: kind,
    read: async () => ({
      status: 200,
      xml: syntheticEconomic(kind, clock()),
      etag: '"numeric"',
      modified: null,
    }),
  });
  it('combines OR countries/topics with AND dimensions/search and keeps unknown separate', async () => {
    const u = await user();
    body = feed([
      'India and United States inflation payroll bulletin',
      'United States bond market update',
      'Japan crypto market update',
      'General bulletin',
    ]);
    await news.ingest(emptyStats(), guard, signal());
    const page = await news.page(
      u.identity,
      NewsQuery.parse({ countries: 'IN,US', topics: 'employment,inflation' }),
    );
    expect(page.items.map((r) => r.headline)).toEqual([
      'India and United States inflation payroll bulletin',
    ]);
    expect(page.items[0]).toMatchObject({
      countries: ['IN', 'US'],
      topics: ['employment', 'inflation'],
    });
    expect(
      (await news.page(u.identity, NewsQuery.parse({ countries: 'US', topics: 'crypto' }))).items,
    ).toEqual([]);
    expect(
      (await news.page(u.identity, NewsQuery.parse({ countries: 'unknown' }))).items.map(
        (r) => r.headline,
      ),
    ).toEqual(['General bulletin']);
    expect(
      (await news.page(u.identity, NewsQuery.parse({ countries: 'US', query: 'bond' }))).items.map(
        (r) => r.headline,
      ),
    ).toEqual(['United States bond market update']);
  });
  it('binds filters to cursors, normalizes selection ordering and rejects changed scope', async () => {
    const u = await user();
    body = feed([
      'India US economy inflation first',
      'India US economy inflation second',
      'India US economy inflation third',
    ]);
    await news.ingest(emptyStats(), guard, signal());
    const q = NewsQuery.parse({ countries: 'US,IN', topics: 'inflation', limit: 1 });
    const first = await news.page(u.identity, q);
    expect(first.nextCursor).toBeTruthy();
    expect(
      (await news.page(u.identity, { ...q, countries: 'IN,US', cursor: first.nextCursor! })).items,
    ).toHaveLength(1);
    await expect(
      news.page(u.identity, { ...q, topics: 'stocks', cursor: first.nextCursor! }),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      news.page(u.identity, { ...q, countries: 'US', cursor: first.nextCursor! }),
    ).rejects.toMatchObject({ status: 409 });
  });
  it('classifies retained legacy metadata without replacing first attribution or content', async () => {
    const u = await user();
    body = feed(['India inflation']);
    await news.ingest(emptyStats(), guard, signal());
    const first = await news.models.Article.findOne().lean();
    await news.models.Article.collection.updateOne(
      { _id: first!._id },
      { $unset: { countries: 1, topics: 1, classification: 1 } },
    );
    body = feed(['Japan crypto']);
    await news.ingest(emptyStats(), guard, signal());
    const retained = (
      await news.page(u.identity, NewsQuery.parse({ countries: 'IN', topics: 'inflation' }))
    ).items;
    expect(retained[0]?.headline).toBe('India inflation');
    expect(retained[0]?.publishedAt).toBe(first!.publishedAt.toISOString());
  });
  it('stores exact Decimal128 numerical data separately with non-mutating filtered no-store reads', async () => {
    const u = await user();
    await buy(u, 'AAPL:US');
    const data = new NewsService(
      env,
      domain,
      [
        provider,
        economicProvider('cpi'),
        economicProvider('payroll'),
        economicProvider('unemployment'),
      ],
      clock,
    );
    await data.initialize();
    const economics = JSON.stringify(await domain.models.Economic.find().lean()),
      portfolio = JSON.stringify(await domain.models.Portfolio.find().lean());
    const stats = emptyStats();
    await data.ingest(stats, guard, signal());
    expect(stats).toMatchObject({ requested: 4, accepted: 4, missing: 0 });
    const page = await data.economic(EconomicQuery.parse({}));
    expect(page.items).toHaveLength(4);
    expect(page.items.every((r) => r.fixture)).toBe(true);
    const persisted = await data.models.Release.findOne({ _id: 'payroll-change' }).lean();
    expect(persisted?.value.toString()).toBe('12345');
    expect(persisted?.value._bsontype).toBe('Decimal128');
    expect((await data.economic(EconomicQuery.parse({ countries: 'IN' }))).items).toEqual([]);
    expect(
      (await data.economic(EconomicQuery.parse({ topics: 'employment' }))).items.map(
        (r) => r.metric,
      ),
    ).toEqual(['payroll-change', 'unemployment-rate']);
    const application = app(new MemoryCache(), data);
    await request(application).get('/api/v1/news/economic-releases').expect(401);
    const response = await request(application)
      .get('/api/v1/news/economic-releases')
      .auth(u.token, { type: 'bearer' })
      .expect(200);
    expect(response.headers['cache-control']).toBe('no-store');
    for (const query of ['portfolioId=other', 'countries=US,US', 'topics=bad', 'source=bls-cpi'])
      await request(application)
        .get('/api/v1/news/economic-releases?' + query)
        .auth(u.token, { type: 'bearer' })
        .expect(400);
    await request(application)
      .post('/api/v1/news/economic-releases')
      .auth(u.token, { type: 'bearer' })
      .send({})
      .expect(405);
    expect(JSON.stringify(await domain.models.Economic.find().lean())).toBe(economics);
    expect(JSON.stringify(await domain.models.Portfolio.find().lean())).toBe(portfolio);
    expect(page.sources).toHaveLength(3);
    expect((await data.page(u.identity, NewsQuery.parse({}))).sources).toHaveLength(1);
  });
  it('preserves valid figures on malformed/older responses and reports unavailable, stale and recovery', async () => {
    let text = syntheticEconomic('payroll', clock());
    const readNumeric = async () => ({
      status: 200 as const,
      xml: text,
      etag: null,
      modified: null,
    });
    const data = new NewsService(
      env,
      domain,
      [{ ...economicProvider('payroll'), read: readNumeric }],
      clock,
    );
    await data.initialize();
    await data.ingest(emptyStats(), guard, signal());
    const old = await data.models.Release.find().lean();
    now = new Date(now.getTime() + 16 * 60000);
    expect((await data.sources(true))[0]?.status).toBe('stale');
    text = '<broken>';
    await data.ingest(emptyStats(), guard, signal());
    expect((await data.sources(true))[0]?.status).toBe('unavailable');
    expect(await data.models.Release.find().lean()).toEqual(old);
    text = syntheticEconomic('payroll', new Date('2026-09-01T00:00:00Z'));
    await data.ingest(emptyStats(), guard, signal());
    expect(await data.models.Release.find().lean()).toEqual(old);
    text = syntheticEconomic('payroll', clock());
    await data.ingest(emptyStats(), guard, signal());
    expect((await data.sources(true))[0]?.status).toBe('fresh');
    const changed = await data.models.Release.find().lean();
    expect(changed[0]?.period).toBe('2026-10');
    expect(await data.models.Release.countDocuments()).toBe(1);
  });
  it('caps parallel reads and prevents publishing when the generation guard is lost', async () => {
    let active = 0,
      peak = 0;
    const providers = [
      economicProvider('cpi'),
      economicProvider('payroll'),
      economicProvider('unemployment'),
    ].map((p) => ({
      ...p,
      read: async (...args: Parameters<FeedProvider['read']>) => {
        active++;
        peak = Math.max(peak, active);
        await new Promise((r) => setTimeout(r, 20));
        active--;
        return p.read(...args);
      },
    }));
    const data = new NewsService(env, domain, providers, clock);
    await data.initialize();
    await data.ingest(emptyStats(), guard, signal());
    expect(peak).toBe(3);
    expect(await data.models.Release.countDocuments()).toBe(4);
    await data.models.Release.deleteMany({});
    let count = 0;
    await expect(
      data.ingest(
        emptyStats(),
        async () => {
          if (++count > 1) throw new Error('Generation lost');
        },
        signal(),
      ),
    ).rejects.toThrow('Generation lost');
    expect(await data.models.Release.countDocuments()).toBe(0);
    expect(
      () =>
        new NewsService(
          env,
          domain,
          [
            ...providers,
            provider,
            { ...provider, id: 'yahoo' },
            { ...provider, id: 'wsj' },
            { ...provider, id: 'bloomberg' },
            { ...provider, id: 'sec' },
            { ...provider, id: 'ftc' },
            { ...provider, id: 'nist' },
            { ...provider, id: 'bitcoin-core' },
          ],
          clock,
        ),
    ).toThrow('Invalid source registry');
  });
});
describe('owned news, bounded ingestion and strict read-only access', () => {
  it('ingests idempotently with canonical metadata and never mutates economic state', async () => {
    const u = await user();
    await buy(u, 'AAPL:US');
    const before = JSON.stringify(await domain.models.Economic.find().lean());
    const stats = emptyStats();
    await news.ingest(stats, guard, signal());
    await news.ingest(emptyStats(), guard, signal());
    expect(stats).toMatchObject({ requested: 1, accepted: 1, missing: 0 });
    expect(await news.models.Article.countDocuments()).toBe(4);
    expect(JSON.stringify(await domain.models.Economic.find().lean())).toBe(before);
    const page = await news.page(u.identity, NewsQuery.parse({ portfolioId: u.portfolio.id }));
    expect(page.fixture).toBe(true);
    expect(page.items[0]?.relevantInstruments).toEqual(['AAPL:US']);
    expect(page.sources[0]).toMatchObject({ status: 'fresh', enabled: true });
    expect(JSON.stringify(page)).not.toContain('etag');
  });
  it('orders by distinct held matches and stable publication/id; filters/searches only permitted text', async () => {
    const u = await user();
    await buy(u, 'AAPL:US');
    await buy(u, 'MSFT:US');
    await buy(u, 'TCS:NSE');
    await news.ingest(emptyStats(), guard, signal());
    const page = await news.page(u.identity, NewsQuery.parse({ portfolioId: u.portfolio.id }));
    expect(page.items[0]?.relevance).toBe(2);
    expect(page.items[1]?.relevance).toBe(1);
    const portfolio = await news.page(
      u.identity,
      NewsQuery.parse({ portfolioId: u.portfolio.id, view: 'portfolio' }),
    );
    expect(portfolio.items).toHaveLength(2);
    expect(
      (
        await news.page(
          u.identity,
          NewsQuery.parse({ view: 'market', query: 'explicit test snippet' }),
        )
      ).items,
    ).toHaveLength(4);
    expect((await news.page(u.identity, NewsQuery.parse({ query: '[a-z].*' }))).items).toHaveLength(
      0,
    );
    expect((await news.page(u.identity, NewsQuery.parse({ source: 'yahoo' }))).items).toHaveLength(
      0,
    );
    const sorted = (await news.page(u.identity, NewsQuery.parse({ view: 'market' }))).items.map(
      (i) => i.id,
    );
    expect(sorted).toEqual([...sorted].sort());
  });
  it('has empty current-owned relevance without hiding general news and rejects cross-owner scope', async () => {
    const a = await user(),
      b = await user('Bob');
    await buy(b, 'BTC:CRYPTO');
    await news.ingest(emptyStats(), guard, signal());
    expect(
      (await news.page(a.identity, NewsQuery.parse({ view: 'portfolio' }))).items,
    ).toHaveLength(0);
    expect((await news.page(a.identity, NewsQuery.parse({ view: 'market' }))).items).toHaveLength(
      4,
    );
    await expect(
      news.page(a.identity, NewsQuery.parse({ portfolioId: b.portfolio.id })),
    ).rejects.toMatchObject({ status: 404 });
    const id = (await news.page(b.identity, NewsQuery.parse({}))).items[0]!.id;
    await expect(
      news.detail(a.identity, id, { portfolioId: b.portfolio.id }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(news.detail(a.identity, 'f'.repeat(64), {})).rejects.toMatchObject({
      status: 404,
    });
    await expect(news.detail(a.identity, 'control/id', {})).rejects.toMatchObject({
      status: 404,
    });
    await expect(
      news.page(a.identity, NewsQuery.parse({ portfolioId: 'not-an-id' })),
    ).rejects.toMatchObject({ status: 404 });
  });
  it('paginates with signed scope/snapshot and rejects tamper, changed filters/revision/owner and expiry', async () => {
    const a = await user(),
      b = await user('Bob');
    await news.ingest(emptyStats(), guard, signal());
    const q = NewsQuery.parse({ limit: 2 });
    const first = await news.page(a.identity, q),
      second = await news.page(a.identity, { ...q, cursor: first.nextCursor! });
    expect(first.nextCursor).toBeTruthy();
    expect(second.nextCursor).toBeNull();
    expect(new Set([...first.items, ...second.items].map((i) => i.id)).size).toBe(4);
    for (const input of [
      { ...q, cursor: first.nextCursor!.slice(0, -2) + 'xx' },
      { ...q, cursor: first.nextCursor!, query: 'changed' },
      { ...q, cursor: 'invalid' },
    ])
      await expect(news.page(a.identity, input)).rejects.toMatchObject({ status: 409 });
    await expect(news.page(b.identity, { ...q, cursor: first.nextCursor! })).rejects.toMatchObject({
      status: 409,
    });
    await buy(a, 'AAPL:US');
    await expect(news.page(a.identity, { ...q, cursor: first.nextCursor! })).rejects.toMatchObject({
      status: 409,
    });
    const fresh = await news.page(a.identity, q);
    now = new Date(now.getTime() + 11 * 60000);
    await expect(news.page(a.identity, { ...q, cursor: fresh.nextCursor! })).rejects.toMatchObject({
      status: 409,
    });
  });
  it('uses currently owned quantities after sells/voids, with financially read-only News retrieval', async () => {
    const u = await user();
    await buy(u, 'AAPL:US');
    await news.ingest(emptyStats(), guard, signal());
    const sold = await domain.append(
      u.identity,
      u.portfolio.id,
      {
        type: 'SELL',
        instrumentId: 'AAPL:US',
        quantity: '1',
        price: '11',
        fees: '0',
        effectiveAt: '2026-01-05T15:01:00.000Z',
        tradingDate: '2026-01-05',
      },
      randomBytes(12).toString('hex'),
    );
    expect(
      (await news.page(u.identity, NewsQuery.parse({ view: 'portfolio' }))).items,
    ).toHaveLength(0);
    await domain.void(u.identity, u.portfolio.id, sold.record.id, 'Explicit test correction');
    const before = JSON.stringify(
      await Promise.all([
        domain.models.Portfolio.find().lean(),
        domain.models.Economic.find().lean(),
        domain.models.Void.find().lean(),
        domain.models.Projection.find().lean(),
      ]),
    );
    const restored = await news.page(u.identity, NewsQuery.parse({ view: 'portfolio' }));
    expect(restored.items).toHaveLength(1);
    await news.detail(u.identity, restored.items[0]!.id, {});
    expect(
      JSON.stringify(
        await Promise.all([
          domain.models.Portfolio.find().lean(),
          domain.models.Economic.find().lean(),
          domain.models.Void.find().lean(),
          domain.models.Projection.find().lean(),
        ]),
      ),
    ).toBe(before);
  });
  it('isolates failures, preserves prior observations and distinguishes 304 checks/stale/unavailable', async () => {
    const u = await user();
    await news.ingest(emptyStats(), guard, signal());
    const old = await news.models.Article.find().lean();
    now = new Date(now.getTime() + 60000);
    status = 304;
    await news.ingest(emptyStats(), guard, signal());
    expect(read.mock.calls.at(-1)?.[0]).toBe('"fixture-tag"');
    expect(await news.models.Article.find().lean()).toEqual(old);
    now = new Date(now.getTime() + 16 * 60000);
    expect((await news.sources())[0]?.status).toBe('stale');
    read.mockRejectedValue(new Error('SECRET upstream full body'));
    const stats = emptyStats();
    await news.ingest(stats, guard, signal());
    expect(stats.missing).toBe(1);
    expect((await news.sources())[0]?.status).toBe('unavailable');
    expect(await news.models.Article.find().lean()).toEqual(old);
    expect(JSON.stringify(await news.models.Source.find().lean())).not.toContain('SECRET');
    expect((await news.page(u.identity, NewsQuery.parse({}))).items).toHaveLength(4);
  });
  it('keeps a valid peer after malformed/partial sources, and cleans only expired news', async () => {
    const bad: FeedProvider = {
      ...provider,
      id: 'yahoo',
      name: 'Explicit broken source fixture',
      read: async () => ({ status: 200, xml: '<broken>', etag: null, modified: null }),
    };
    const combined = new NewsService(env, domain, [bad, provider], clock);
    await combined.initialize();
    const stats = emptyStats();
    await combined.ingest(stats, guard, signal());
    expect(stats).toMatchObject({ accepted: 1, missing: 1 });
    body = feed(['Valid new headline']).replace(
      '</channel>',
      '<item><title>Invalid without link</title></item></channel>',
    );
    await news.ingest(emptyStats(), guard, signal());
    expect((await news.sources())[0]?.reason).toContain('invalid');
    status = 304;
    const partial = emptyStats();
    await news.ingest(partial, guard, signal());
    expect((await news.sources())[0]?.status).toBe('partial');
    expect(partial.stale).toBe(1);
    status = 200;
    const u = await user();
    await buy(u, 'AAPL:US');
    now = new Date(now.getTime() + 31 * 86400000);
    const cleaned = emptyStats();
    await news.housekeeping(cleaned, guard);
    expect(cleaned.cleaned).toBeGreaterThan(0);
    expect(await news.models.Article.countDocuments()).toBe(0);
    expect(await domain.models.Economic.countDocuments()).toBe(1);
  });
  it('rejects ungrounded304, mode mismatch, unsafe registry and cancellation without late writes', async () => {
    status = 304;
    await news.ingest(emptyStats(), guard, signal());
    expect((await news.sources())[0]?.status).toBe('unavailable');
    const wrong = new NewsService(env, domain, [{ ...provider, fixture: false }], clock);
    await expect(wrong.ingest(emptyStats(), guard, signal())).rejects.toThrow('mode mismatch');
    expect(() => new NewsService(env, domain, [provider, provider])).toThrow(
      'Invalid source registry',
    );
    const abort = new AbortController();
    abort.abort();
    await expect(news.ingest(emptyStats(), guard, abort.signal)).rejects.toThrow();
    expect(await news.models.Article.countDocuments()).toBe(0);
    status = 200;
    await news.models.Source.updateOne(
      { _id: provider.id },
      { $set: { policyVersion: 0, etag: 'obsolete' } },
    );
    await news.ingest(emptyStats(), guard, signal());
    expect(read.mock.calls.at(-1)?.slice(0, 2)).toEqual([null, null]);
    await news.models.Article.deleteMany({});
    await expect(
      news.ingest(
        emptyStats(),
        async () => {
          throw new Error('Lock lost');
        },
        signal(),
      ),
    ).rejects.toThrow('Lock lost');
  });
  it('enforces authentication, strict filters, safe errors, read-only methods and bounded throttling', async () => {
    const a = await user(),
      b = await user('Bob');
    await news.ingest(emptyStats(), guard, signal());
    const application = app();
    await request(application).get('/api/v1/news').expect(401);
    await request(application)
      .get('/api/v1/news?userId=other')
      .auth(a.token, { type: 'bearer' })
      .expect(400);
    await request(application)
      .get('/api/v1/news?limit=31')
      .auth(a.token, { type: 'bearer' })
      .expect(400);
    await request(application)
      .get('/api/v1/news?portfolioId=' + b.portfolio.id)
      .auth(a.token, { type: 'bearer' })
      .expect(404);
    await request(application)
      .post('/api/v1/news')
      .auth(a.token, { type: 'bearer' })
      .send({})
      .expect(405);
    const response = await request(application)
      .get('/api/v1/news')
      .auth(a.token, { type: 'bearer' })
      .expect(200);
    expect(response.headers['cache-control']).toBe('no-store');
    const detail = await request(application)
      .get('/api/v1/news/' + response.body.items[0].id)
      .auth(a.token, { type: 'bearer' })
      .expect(200);
    expect(detail.body.article.fixture).toBe(true);
    await request(application)
      .get('/api/v1/news/' + response.body.items[0].id + '?cursor=ignored')
      .auth(a.token, { type: 'bearer' })
      .expect(400);
    const blocked = new MemoryCache();
    vi.spyOn(blocked, 'increment').mockResolvedValue(61);
    await request(app(blocked)).get('/api/v1/news').auth(a.token, { type: 'bearer' }).expect(429);
    vi.spyOn(blocked, 'increment').mockRejectedValue(new Error('secret Redis failure'));
    const error = await request(app(blocked))
      .get('/api/v1/news')
      .auth(a.token, { type: 'bearer' })
      .expect(503);
    expect(JSON.stringify(error.body)).not.toContain('secret');
  });
  it('runs bounded news ingestion through durable BullMQ and deduplicates without financial mutations', async () => {
    const redis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: 1, commandTimeout: 2000 });
    const jobs = new JobService(
      env,
      domain,
      new ObservedMarketGateway(connection, new LocalFixtureMarketGateway(env), true),
      redis,
      { news, isolatedTestNamespace: randomBytes(8).toString('hex') },
    );
    await jobs.initialize();
    const runner = new BullMQJobRunner(jobs);
    const before = JSON.stringify(await domain.models.Portfolio.find().lean());
    try {
      await runner.start();
      const first = await jobs.operator('news-ingest', 'bounded_news_test');
      expect((await jobs.operator('news-ingest', 'bounded_news_test')).id).toBe(first.id);
      await expect
        .poll(async () => (await jobs.models.Run.findById(first.id).lean())?.state)
        .toBe('completed');
      expect(await news.models.Article.countDocuments()).toBe(4);
      expect(read).toHaveBeenCalledTimes(1);
      expect(await domain.models.Economic.countDocuments()).toBe(0);
      expect(JSON.stringify(await domain.models.Portfolio.find().lean())).toBe(before);
    } finally {
      await runner.close();
      const keys = await redis.keys(jobs.namespace + ':*');
      if (keys.length) await redis.del(...keys);
      await redis.quit();
    }
  }, 15000);
  it('fences News lease loss, expiry, timeout and late responses before retry recovery', async () => {
    const redis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: 1, commandTimeout: 2000 });
    const jobs = new JobService(
      env,
      domain,
      new ObservedMarketGateway(connection, new LocalFixtureMarketGateway(env), true),
      redis,
      { news, isolatedTestNamespace: randomBytes(8).toString('hex'), timeoutMs: 150, leaseMs: 500 },
    );
    await jobs.initialize();
    jobs.attach({ enqueue: async () => {}, close: async () => {} });
    try {
      const run = await jobs.operator('news-ingest', 'fenced_news_test');
      const lease = new Lease(redis, jobs.namespace + ':jobs:lease:news');
      expect(await lease.acquire(75)).toBe(true);
      await expect(jobs.execute(run.id)).rejects.toMatchObject({ code: 'LOCK_CONTENDED' });
      await new Promise((resolve) => setTimeout(resolve, 100));
      read.mockImplementation(async () => {
        await redis.del(jobs.namespace + ':jobs:lease:news');
        return { status: 200, xml: body, etag: null, modified: null };
      });
      await expect(jobs.execute(run.id)).rejects.toMatchObject({ code: 'LOCK_LOST' });
      expect(await news.models.Article.countDocuments()).toBe(0);
      read.mockImplementation(async () => {
        await new Promise((resolve) => setTimeout(resolve, 220));
        return { status: 200, xml: body, etag: null, modified: null };
      });
      await expect(jobs.execute(run.id)).rejects.toMatchObject({ code: 'TIMEOUT' });
      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(await news.models.Article.countDocuments()).toBe(0);
      read.mockImplementation(async () => ({ status: 200, xml: body, etag: null, modified: null }));
      const recovery = new JobService(
        env,
        domain,
        new ObservedMarketGateway(connection, new LocalFixtureMarketGateway(env), true),
        redis,
        { news, isolatedTestNamespace: jobs.namespace.split(':').at(-1)! },
      );
      await recovery.execute(run.id);
      expect((await jobs.models.Run.findById(run.id).lean())?.state).toBe('completed');
      expect(await news.models.Article.countDocuments()).toBe(4);
    } finally {
      const keys = await redis.keys(jobs.namespace + ':*');
      if (keys.length) await redis.del(...keys);
      await redis.quit();
    }
  }, 15000);
});
