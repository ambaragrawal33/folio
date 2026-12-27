import { randomBytes, randomUUID } from 'node:crypto';
import { beforeAll, beforeEach, afterAll, it, expect } from 'vitest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import type { Express } from 'express';
import { indiaTransactionDate } from '@folio/shared';
import { AuthService } from '../src/services/auth.ts';
import { DomainService } from '../src/services/domain.ts';
import { PasswordAuthProvider } from '../src/providers/password-auth.ts';
import { instrumentMaster } from '../src/models/instrument-master.ts';
import type { MarketGateway } from '../src/providers/market.ts';
import { parseEnv } from '../src/config/env.ts';
import { createApp } from '../src/app.ts';
import { createLogger } from '../src/config/logger.ts';
import { MemoryCache } from '../src/services/cache.ts';
const env = parseEnv({
  NODE_ENV: 'test',
  MONGODB_URI: 'mongodb://localhost/folio_management_test',
  REDIS_URL: 'redis://localhost',
  WEB_ORIGIN: 'http://localhost:5173',
});
const market: MarketGateway = {
  quotes: async (instruments) =>
    quotePrice === null
      ? []
      : instruments.map((i) => ({
          instrumentId: i.id,
          currency: i.currency,
          price: quotePrice!,
          referencePrice: null,
          referencePeriod: 'previous-close' as const,
          source: 'Explicit integration-test fixture',
          asOf: now.toISOString(),
          status: quoteStatus,
          fixture: true,
        })),
  rates: async () => ({
    INR: {
      rate: '1',
      rateDate: now.toISOString().slice(0, 10),
      source: 'identity',
      reference: 'INR/INR',
      asOf: now.toISOString(),
      status: 'fresh' as const,
    },
  }),
  historicalFx: async () => null,
  history: async () => ({
    status: 'unavailable',
    reason: 'Explicit unit-test unavailable gateway',
    label: 'History unavailable',
    points: [],
    source: null,
    fixture: false,
  }),
};
const password = 'Portfolio management integration passphrase!';
const database = 'folio_value_history_test_' + randomBytes(8).toString('hex');
let now = new Date();
let quotePrice: string | null = null;
let quoteStatus: 'fresh' | 'stale' = 'fresh';
let repl: MongoMemoryReplSet | undefined,
  connection: mongoose.Connection,
  auth: AuthService,
  domain: DomainService,
  app: Express,
  passwordHash: string;
beforeAll(async () => {
  const supplied = process.env['FOLIO_TEST_MONGODB_URI'];
  if (!supplied)
    repl = await MongoMemoryReplSet.create({
      binary: { version: '8.2.12' },
      replSet: { count: 1 },
    });
  connection = await mongoose
    .createConnection(supplied ?? repl!.getUri(), { dbName: database })
    .asPromise();
  passwordHash = await new PasswordAuthProvider().hash(password);
}, 180000);
beforeEach(async () => {
  auth = new AuthService(connection, env, new PasswordAuthProvider(), { send: async () => {} });
  await auth.initialize();
  now = new Date();
  quotePrice = null;
  quoteStatus = 'fresh';
  domain = new DomainService(auth, market, () => now);
  await domain.initialize(instrumentMaster);
  for (const m of Object.values(auth.models)) await m.deleteMany({});
  for (const m of [domain.models.Portfolio, domain.models.Projection, domain.models.ValueHistory])
    await m.deleteMany({});
  for (const m of [
    domain.models.Economic,
    domain.models.Void,
    domain.models.Deletion,
    domain.models.Creation,
  ])
    await m.collection.deleteMany({});
  app = createApp(
    env,
    { probe: async () => ({ mongo: true, redis: true }), close: async () => {} },
    createLogger('silent'),
    undefined,
    { service: auth, cache: new MemoryCache(), domain },
  );
});
afterAll(async () => {
  if (connection) {
    await connection.dropDatabase();
    await connection.close();
  }
  await repl?.stop();
});
async function user(name = 'Alice') {
  const row = await auth.models.User.create({
    name,
    email: name.toLowerCase() + '@example.test',
    passwordHash,
    emailVerifiedAt: new Date(),
  });
  const login = await auth.login({ email: row.email, password }, { ip: 'test', userAgent: 'test' });
  const identity = await auth.authenticate(login.response.accessToken);
  return {
    identity,
    token: login.response.accessToken,
    portfolio: await domain.createDefault(identity),
  };
}
function headers(token: string) {
  return { Authorization: 'Bearer ' + token, Origin: env.WEB_ORIGIN, 'X-Folio-CSRF': '1' };
}

it('authenticates and scopes reads/captures, rejects client values and keeps GET read-only', async () => {
  const a = await user('Alice'),
    b = await user('Bob');
  const url = '/api/v1/portfolios/' + a.portfolio.id + '/value-history';
  await request(app).get(url).expect(401);
  await request(app).get(url).set(headers(b.token)).expect(404);
  await request(app).post(url).set(headers(b.token)).send({}).expect(404);
  await request(app)
    .post(url)
    .set({ Authorization: 'Bearer ' + a.token })
    .send({})
    .expect(403);
  await request(app).post(url).set(headers(a.token)).send({ value: '99999' }).expect(400);
  await request(app)
    .get(url + '?userId=bad')
    .set(headers(a.token))
    .expect(400);
  const empty = await request(app).get(url).set(headers(a.token)).expect(200);
  expect(empty.headers['cache-control']).toBe('no-store');
  expect(empty.body.points).toEqual([]);
  expect(await domain.models.ValueHistory.countDocuments()).toBe(0);
  const first = await request(app).post(url).set(headers(a.token)).send({}).expect(200);
  expect(first.body.points[0]).toMatchObject({
    value: '0',
    status: 'empty',
    total: 0,
    revision: 0,
  });
  await Promise.all([
    domain.valueHistory(a.identity, a.portfolio.id, true),
    domain.valueHistory(a.identity, a.portfolio.id, true),
  ]);
  expect((await domain.valueHistory(a.identity, a.portfolio.id)).retainedCount).toBe(1);
  expect(await domain.models.Economic.countDocuments()).toBe(0);
  expect((await domain.models.Portfolio.findById(a.portfolio.id))?.revision).toBe(0);
  await domain.deleteEmptyPortfolio(
    a.identity,
    a.portfolio.id,
    { confirmation: 'DELETE', expectedVersion: 0 },
    randomUUID(),
  );
  expect(await domain.models.ValueHistory.countDocuments()).toBe(0);
  await request(app).get(url).set(headers(a.token)).expect(404);
});
it('captures server Decimal valuation, transaction changes, missing gaps, stale provenance and privacy erasure', async () => {
  const a = await user('Alice');
  await domain.valueHistory(a.identity, a.portfolio.id, true);
  const input = {
    ...indiaTransactionDate('2026-10-20', 'NSE'),
    type: 'BUY',
    instrumentId: 'TCS:NSE',
    quantity: '3',
    price: '100',
    fees: '0',
  };
  const preview = await domain.preview(a.identity, a.portfolio.id, input);
  await domain.append(a.identity, a.portfolio.id, input, randomUUID(), preview.receipt);
  quotePrice = '90.123456789012345678';
  let history = await domain.valueHistory(a.identity, a.portfolio.id, true);
  expect(history.points).toHaveLength(2);
  expect(history.points.at(-1)).toMatchObject({
    revision: 1,
    value: '270.370370367037037034',
    status: 'fresh',
    fixture: true,
  });
  now = new Date(now.getTime() + 60001);
  quotePrice = null;
  history = await domain.valueHistory(a.identity, a.portfolio.id, true);
  expect(history.points.at(-1)).toMatchObject({ value: null, knownValue: '0', status: 'partial' });
  now = new Date(now.getTime() + 60001);
  quotePrice = '80';
  quoteStatus = 'stale';
  history = await domain.valueHistory(a.identity, a.portfolio.id, true);
  expect(history.points.at(-1)).toMatchObject({
    value: '240',
    status: 'stale',
    sources: ['Explicit integration-test fixture', 'identity'],
  });
  const exported = await auth.exportAccount(a.identity);
  expect(exported.domain?.portfolioValueHistory?.[0]?.points).toHaveLength(4);
  expect(await domain.models.Economic.countDocuments()).toBe(1);
  expect(await domain.models.Void.countDocuments()).toBe(0);
  expect((await domain.models.Portfolio.findById(a.portfolio.id))?.revision).toBe(1);
  await auth.deleteAccount(a.identity, password, { ip: 'test', userAgent: 'test' });
  expect(await domain.models.ValueHistory.countDocuments()).toBe(0);
  await expect(domain.valueHistory(a.identity, a.portfolio.id, true)).rejects.toMatchObject({
    status: 404,
  });
});
it('rejects demo captures and rejects an observation when the ledger revision changes during resolution', async () => {
  const a = await user('Alice');
  a.identity.user.demoReadonly = true;
  await expect(domain.valueHistory(a.identity, a.portfolio.id, true)).rejects.toMatchObject({
    status: 403,
  });
  a.identity.user.demoReadonly = false;
  const original = market.rates;
  market.rates = async () => {
    await domain.models.Portfolio.updateOne({ _id: a.portfolio.id }, { $inc: { revision: 1 } });
    return {};
  };
  try {
    await expect(domain.valueHistory(a.identity, a.portfolio.id, true)).rejects.toMatchObject({
      status: 409,
      code: 'PORTFOLIO_CHANGED',
    });
  } finally {
    market.rates = original;
  }
  expect(await domain.models.ValueHistory.countDocuments()).toBe(0);
});
