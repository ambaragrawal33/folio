import { parseEnv } from './config/env.ts';
import { createLogger } from './config/logger.ts';
import { connectInfrastructure } from './services/infrastructure.ts';
import { createApp } from './app.ts';
import { AuthService } from './services/auth.ts';
import { RedisCache } from './services/cache.ts';
import { PasswordAuthProvider } from './providers/password-auth.ts';
import { developmentEmail } from './providers/email.ts';
import { DomainService } from './services/domain.ts';
import { LiveMarketGateway } from './providers/adapters.ts';
import { RedisMarketCache } from './services/market-cache.ts';
import { DemoMarketGateway, seedDemo } from './services/demo.ts';
import { instrumentMaster, marketInstrumentMaster } from './models/instrument-master.ts';
import { LocalFixtureMarketGateway } from './providers/local-fixture.ts';
import { ObservedMarketGateway } from './jobs/observations.ts';
import { BullMQJobRunner, StatelessJobRunner, JobService } from './jobs/runner.ts';
import { NewsService } from './news/service.ts';
import { Lease } from './jobs/lease.ts';
import { LiveFeed } from './providers/live-feed.ts';
import { runDueAlerts } from './services/planning.ts';
import { closeLiveConnections } from './routes/live.ts';
let logger: ReturnType<typeof createLogger> | undefined;
try {
  const env = parseEnv(process.env);
  logger = createLogger(env.LOG_LEVEL);
  const dependencies = await connectInfrastructure(env);
  if (!dependencies.mongo || !dependencies.redis)
    throw new Error('Auth infrastructure unavailable');
  const service = new AuthService(
    dependencies.mongo,
    env,
    new PasswordAuthProvider(),
    developmentEmail(env),
  );
  await service.initialize();
  const upstream = env.DEMO_MODE
    ? new DemoMarketGateway(env)
    : env.LOCAL_FIXTURE_MODE
      ? new LocalFixtureMarketGateway(env)
      : new LiveMarketGateway(
          env,
          new RedisMarketCache(dependencies.redis, env.REFRESH_TOKEN_SECRET),
          marketInstrumentMaster,
        );
  const market =
    env.LOCAL_JOBS_ENABLED && !env.DEMO_MODE
      ? new ObservedMarketGateway(dependencies.mongo, upstream, env.LOCAL_FIXTURE_MODE)
      : upstream;
  const domain = new DomainService(service, market);
  const liveFeed =
    !env.DEMO_MODE && !env.LOCAL_FIXTURE_MODE && env.NODE_ENV !== 'production'
      ? new LiveFeed(env)
      : undefined;
  domain.liveFeed = liveFeed;
  await domain.initialize(instrumentMaster);
  if (env.DEMO_MODE) await seedDemo(env, service, domain);
  const news = new NewsService(env, domain);
  await news.initialize();
  // Explicit fixture/demo modes ingest synthetic RSS, never normal accounts or live providers.
  if (env.LOCAL_FIXTURE_MODE || env.DEMO_MODE) {
    const seedLease = new Lease(dependencies.redis, env.CACHE_NAMESPACE + ':jobs:lease:news');
    const seedSignal = AbortSignal.timeout(5000);
    if (await seedLease.acquire(7000))
      try {
        await news.ingest(
          {
            requested: 0,
            accepted: 0,
            missing: 0,
            stale: 0,
            reused: 0,
            durationMs: 0,
            providerMs: 0,
            lockWaitMs: 0,
            cleaned: 0,
          },
          async () => seedLease.check(seedSignal),
          seedSignal,
        );
      } finally {
        await seedLease.release();
      }
  }
  const jobs =
    market instanceof ObservedMarketGateway
      ? new JobService(env, domain, market, dependencies.redis, {
          report: (value) => logger?.info(value, 'Local job attempt'),
          news,
        })
      : undefined;
  const runner = jobs
    ? env.JOB_RUNNER_MODE === 'stateless'
      ? new StatelessJobRunner(jobs)
      : new BullMQJobRunner(jobs)
    : undefined;
  if (jobs) await jobs.initialize();
  const server = createApp(env, dependencies, logger, undefined, {
    service,
    cache: new RedisCache(dependencies.redis),
    domain,
    news,
    ...(jobs ? { jobs } : {}),
  }).listen(
    env.PORT,
    env.LOCAL_FIXTURE_MODE && new URL(env.MONGODB_URI).hostname !== 'mongo'
      ? '127.0.0.1'
      : '0.0.0.0',
    () => logger?.info({ port: env.PORT }, 'Folio foundation started'),
  );
  let checking = false;
  const alerts =
    jobs && !env.DEMO_MODE
      ? setInterval(() => {
          if (checking) return;
          checking = true;
          void runDueAlerts(domain)
            .catch(() => logger?.warn('Alert check deferred'))
            .finally(() => {
              checking = false;
            });
        }, 15000)
      : undefined;
  alerts?.unref();
  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    clearInterval(alerts);
    closeLiveConnections();
    liveFeed?.close();
    server.close(() => {
      void (async () => {
        await runner?.close();
        if (upstream instanceof LiveMarketGateway) await upstream.drain();
        await dependencies.close();
        process.exit(0);
      })();
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
} catch {
  logger?.fatal('Foundation startup failed; check local infrastructure and environment names.');
  if (!logger) process.stderr.write('Foundation configuration is invalid; check .env.example.\n');
  process.exitCode = 1;
}
