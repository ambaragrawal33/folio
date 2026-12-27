import { randomBytes, randomUUID } from 'node:crypto';
import { beforeAll, beforeEach, afterAll, it, expect } from 'vitest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import type { Express } from 'express';
import { TaxProfile, indiaTransactionDate } from '@folio/shared';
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
  quotes: async () => [],
  rates: async () => ({}),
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
const database = 'folio_management_test_' + randomBytes(8).toString('hex');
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
  domain = new DomainService(auth, market);
  await domain.initialize(instrumentMaster);
  for (const m of Object.values(auth.models)) await m.deleteMany({});
  for (const m of [domain.models.Portfolio, domain.models.Projection]) await m.deleteMany({});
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

const taxProfile = () =>
  TaxProfile.parse({
    year: 2026,
    regime: 'new',
    age: 'under60',
    residentCapitalInvestor: true,
    completeIncomeDeclared: true,
    otherIncome: '1000000',
    eligibleDeductions: '0',
    paidTaxCredits: '0',
    outside: { st20: '0', stSlab: '0', ltEligible: '0', ltOther: '0', vda: '0' },
    shortLossBroughtForward: '0',
    longLossBroughtForward: '0',
    classifications: [],
    annotations: [],
  });
it('requires authentication, CSRF, strict query/body, scope and independent tax settings', async () => {
  const a = await user('Alice'),
    b = await user('Bob');
  await request(app).get('/api/v1/tax').expect(401);
  await request(app).get('/api/v1/tax?year=2025').set(headers(a.token)).expect(400);
  await request(app)
    .get('/api/v1/tax?userId=' + b.identity.user.id)
    .set(headers(a.token))
    .expect(400);
  const first = await request(app).get('/api/v1/tax').set(headers(a.token)).expect(200);
  expect(first.body.profile.profile).toBeNull();
  await request(app)
    .put('/api/v1/tax/profile')
    .set({ Authorization: 'Bearer ' + a.token })
    .send({ expectedVersion: 0, profile: taxProfile() })
    .expect(403);
  await request(app)
    .put('/api/v1/tax/profile')
    .set(headers(a.token))
    .send({ expectedVersion: 0, profile: taxProfile(), userId: b.identity.user.id })
    .expect(400);
  await request(app)
    .put('/api/v1/tax/profile')
    .set(headers(a.token))
    .send({ expectedVersion: 0, profile: { ...taxProfile(), residentCapitalInvestor: false } })
    .expect(400);
  await request(app)
    .put('/api/v1/tax/profile')
    .set(headers(a.token))
    .send({ expectedVersion: 0, profile: taxProfile() })
    .expect(200);
  expect((await domain.tax(a.identity)).profile.version).toBe(1);
  expect((await domain.tax(b.identity)).profile.profile).toBeNull();
  await request(app)
    .put('/api/v1/tax/profile')
    .set(headers(a.token))
    .send({ expectedVersion: 0, profile: taxProfile() })
    .expect(409);
  await request(app)
    .put('/api/v1/tax/profile')
    .set(headers(a.token))
    .send({ expectedVersion: 1, profile: { ...taxProfile(), eligibleDeductions: '1000001' } })
    .expect(400);
  expect(await domain.models.Economic.countDocuments()).toBe(0);
  expect(await domain.models.Projection.countDocuments()).toBe(0);
  expect((await domain.models.Portfolio.findById(a.portfolio.id))?.revision).toBe(0);
});
it('persists date-only provenance, rejects tampering and binds confirmation without changing legacy records', async () => {
  const a = await user('Alice');
  const input = {
    ...indiaTransactionDate('2026-10-20', 'NSE'),
    type: 'BUY',
    instrumentId: 'TCS:NSE',
    quantity: '2',
    price: '100',
    fees: '0',
  };
  await expect(
    domain.preview(a.identity, a.portfolio.id, {
      ...input,
      effectiveAt: '2026-10-20T10:00:00.000Z',
    }),
  ).rejects.toMatchObject({ code: 'INDIA_DATE_MISMATCH' });
  const preview = await domain.preview(a.identity, a.portfolio.id, input);
  expect(preview.input.indiaDate).toBe('2026-10-20');
  expect(await domain.models.Economic.countDocuments()).toBe(0);
  const key = randomUUID();
  const booked = await domain.append(a.identity, a.portfolio.id, input, key, preview.receipt);
  expect(booked.record.indiaDate).toBe('2026-10-20');
  expect(booked.record.effectiveAt).toBe('2026-10-19T18:30:00.000Z');
  expect(
    (await domain.append(a.identity, a.portfolio.id, input, key, preview.receipt)).duplicate,
  ).toBe(true);
  const exported = await domain.exportOwned(a.identity.user._id);
  expect(exported.ledger[0]?.record.indiaDate).toBe('2026-10-20');
  expect(exported.recordPortfolios?.[0]?.portfolioId).toBe(a.portfolio.id);
});
it('validates owned annotations, tax categories and concurrent edits without touching the ledger', async () => {
  const a = await user('Alice'),
    b = await user('Bob');
  const input = {
    ...indiaTransactionDate('2026-10-20', 'NSE'),
    type: 'BUY',
    instrumentId: 'TCS:NSE',
    quantity: '2',
    price: '100',
    fees: '0',
  };
  const v = await domain.preview(a.identity, a.portfolio.id, input);
  const record = await domain.append(a.identity, a.portfolio.id, input, randomUUID(), v.receipt);
  const p = {
    ...taxProfile(),
    classifications: [
      {
        instrumentId: 'TCS:NSE',
        category: 'equity-stt',
        reference: 'Contract-note STT confirmation',
      },
    ],
  };
  await expect(
    domain.saveTax(b.identity, {
      expectedVersion: 0,
      profile: {
        ...taxProfile(),
        annotations: [
          { transactionId: record.record.id, amountInr: '200', reference: 'Another owner' },
        ],
      },
    }),
  ).rejects.toMatchObject({ status: 404 });
  await expect(
    domain.saveTax(a.identity, {
      expectedVersion: 0,
      profile: { ...p, classifications: [{ ...p.classifications[0], category: 'vda' }] },
    }),
  ).rejects.toMatchObject({ code: 'TAX_CLASSIFICATION' });
  const results = await Promise.allSettled([
    domain.saveTax(a.identity, { expectedVersion: 0, profile: p }),
    domain.saveTax(a.identity, { expectedVersion: 0, profile: p }),
  ]);
  expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
  const w = await domain.tax(a.identity);
  expect(w.lots).toHaveLength(1);
  expect(w.lots[0]?.cost).toBe('200');
  expect(w.sellTodayTotals).toBeNull();
  expect(w.realizedTotals?.total).toBe('0');
  const exported = await auth.exportAccount(a.identity);
  expect(exported.domain?.taxSettings?.[0]?.version).toBe(1);
  expect(await domain.models.Economic.countDocuments({ userId: a.identity.user._id })).toBe(1);
  await auth.deleteAccount(a.identity, password, { ip: 'test', userAgent: 'test' });
  expect(await domain.models.TaxProfile.countDocuments({ userId: a.identity.user._id })).toBe(0);
  await expect(
    domain.saveTax(a.identity, { expectedVersion: 0, profile: taxProfile() }),
  ).rejects.toMatchObject({ status: 401 });
});
it('denies public demo tax writes', async () => {
  const a = await user('Alice');
  a.identity.user.demoReadonly = true;
  await a.identity.user.save();
  await request(app)
    .put('/api/v1/tax/profile')
    .set(headers(a.token))
    .send({ expectedVersion: 0, profile: taxProfile() })
    .expect(401);
  await expect(
    domain.saveTax(a.identity, { expectedVersion: 0, profile: taxProfile() }),
  ).rejects.toMatchObject({ status: 403, code: 'DEMO_READ_ONLY' });
});
