import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import {
  NewsArticle,
  NewsPage,
  NewsDetail,
  NewsQuery,
  NewsDetailQuery,
  EconomicPage,
  EconomicQuery,
  EconomicRelease,
} from '@folio/shared';
import { Types } from 'mongoose';
import type { Env } from '../config/env.ts';
import type { Identity } from '../services/auth.ts';
import type { DomainService } from '../services/domain.ts';
import type { JobStats } from '@folio/shared';
import type { ClientSession } from 'mongoose';
import { HttpError } from '../utils/http-error.ts';
import { newsModels } from './models.ts';
import { parseFeed, hash, normalize } from './content.ts';
import { newsProviders } from './providers.ts';
import type { FeedProvider } from './providers.ts';
import { instrumentMaster } from '../models/instrument-master.ts';
import { parseEconomic } from './economic.ts';
import { classify } from './classification.ts';
const unavailable = () => new HttpError(404, 'RESOURCE_NOT_FOUND', 'This resource is unavailable.');
// Bump when content/entitlement rules change: old validators cannot validate a new parser policy.
const policyVersion = 4;
const changed = () =>
  new HttpError(
    409,
    'NEWS_CURSOR_CHANGED',
    'The news list changed or expired. Start from the first page.',
  );
const cursorSchema = z.strictObject({
  scope: z.string().length(64),
  asOf: z.iso.datetime(),
  expires: z.number().int(),
  rank: z.number().int().min(0).max(30),
  date: z.iso.datetime(),
  id: z.string().regex(/^[a-f0-9]{64}$/),
});
export class NewsService {
  readonly models;
  readonly providers: readonly FeedProvider[];
  readonly env: Env;
  readonly domain: DomainService;
  private readonly now: () => Date;
  constructor(
    env: Env,
    domain: DomainService,
    providers?: readonly FeedProvider[],
    now: () => Date = () => new Date(),
  ) {
    this.env = env;
    this.domain = domain;
    this.now = now;
    if (providers && env.NODE_ENV !== 'test') throw new Error('Custom feed adapters are test-only');
    this.providers = providers ?? newsProviders(env);
    this.models = newsModels(domain.auth.connection);
    if (
      this.providers.length > 15 ||
      this.providers.filter((p) => p.enabled).length > 10 ||
      new Set(this.providers.map((p) => p.id)).size !== this.providers.length
    )
      throw new Error('Invalid source registry');
  }
  async initialize() {
    await Promise.all(Object.values(this.models).map((m) => m.init()));
  }
  async ingest(
    stats: JobStats,
    guard: (session?: ClientSession) => Promise<void>,
    signal: AbortSignal,
  ) {
    const sources = this.providers.filter((p) => p.enabled);
    stats.requested = sources.length;
    if (!sources.length) stats.missing = 1;
    await guard();
    signal.throwIfAborted();
    // Bounded parallel network reads, serial Mongo publication. Ten fixed feeds at most;
    // each transport has a five-second deadline within the unchanged job deadline.
    const observations = await Promise.all(
      sources.map(async (provider) => {
        const state = await this.models.Source.findById(provider.id).lean();
        const started = performance.now();
        try {
          if (provider.fixture !== Boolean(this.env.LOCAL_FIXTURE_MODE || this.env.DEMO_MODE))
            throw new Error('News mode mismatch');
          const currentPolicy = state?.policyVersion === policyVersion;
          return {
            provider,
            state,
            currentPolicy,
            response: await provider.read(
              currentPolicy ? (state.etag ?? null) : null,
              currentPolicy ? (state.modified ?? null) : null,
              signal,
            ),
            error: null,
            elapsed: performance.now() - started,
          };
        } catch {
          return {
            provider,
            state,
            currentPolicy: false,
            response: null,
            error: 'FEED_UNAVAILABLE',
            elapsed: performance.now() - started,
          };
        }
      }),
    );
    for (const observation of observations) {
      const { provider, state, currentPolicy, response } = observation;
      await guard();
      signal.throwIfAborted();
      if (provider.fixture !== Boolean(this.env.LOCAL_FIXTURE_MODE || this.env.DEMO_MODE))
        throw new Error('News mode mismatch');
      try {
        if (!response || observation.error) throw new Error('Feed unavailable');
        await guard();
        signal.throwIfAborted();
        if (response.status === 304 && (!state?.fetchedAt || !currentPolicy))
          throw new Error('No prior observation');
        const parsed =
          response.status === 200 && !provider.economic
            ? await parseFeed(
                response.xml ?? '',
                instrumentMaster,
                this.now(),
                provider.boardOwnedOnly,
                provider.nationalTopic,
                provider.id,
              )
            : null;
        if (parsed && parsed.rejected && !parsed.articles.length)
          throw new Error('Invalid feed items');
        const acceptedAt = this.now();
        const releases =
          response.status === 200 && provider.economic
            ? await parseEconomic(
                response.xml ?? '',
                provider.economic,
                acceptedAt,
                provider.fixture,
              )
            : [];
        const rejected = parsed?.rejected ?? state?.rejected ?? 0;
        await this.domain.auth.connection.transaction(async (session) => {
          await guard(session);
          signal.throwIfAborted();
          for (const article of parsed?.articles ?? []) {
            // Shared source lease + Mongo job generation fence serialize ingestion. The first attribution wins on cross-source duplicates.
            const prior = await this.models.Article.findOne({
              $or: [{ _id: article.id }, { titleHash: article.titleHash }],
            })
              .session(session)
              .lean();
            if (prior) {
              if (prior._id === article.id && prior.sourceId === provider.id)
                await this.models.Article.updateOne(
                  { _id: prior._id },
                  {
                    $set: {
                      ...classify(
                        prior.headline,
                        prior.snippet ?? null,
                        provider.nationalTopic,
                        instrumentMaster
                          .filter((i) => prior.instruments.includes(i.id))
                          .map((i) => i.assetClass),
                        provider.id,
                      ),
                    },
                  },
                  { session },
                );
              continue;
            }
            const { id, ...fields } = article;
            await this.models.Article.create(
              [
                {
                  _id: id,
                  ...fields,
                  sourceId: provider.id,
                  source: provider.name,
                  ingestedAt: acceptedAt,
                  expiresAt: new Date(article.publishedAt.getTime() + 30 * 86400000),
                  fixture: provider.fixture,
                },
              ],
              { session },
            );
          }
          for (const release of releases) {
            const prior = await this.models.Release.findById(release.metric)
              .session(session)
              .lean();
            // Late/out-of-order responses never overwrite a newer period or newer observation.
            if (
              prior &&
              (prior.period > release.period || prior.reportedAt > new Date(release.reportedAt))
            )
              throw new Error('Older numerical release');
            const { value, ...metadata } = release;
            const decimalValue = Types.Decimal128.fromString(value);
            await this.models.Release.updateOne(
              { _id: release.metric },
              {
                $set: {
                  value: decimalValue,
                  metadata,
                  reportedAt: new Date(release.reportedAt),
                  period: release.period,
                  fixture: release.fixture,
                },
              },
              { upsert: true, session },
            );
          }
          await this.models.Source.updateOne(
            { _id: provider.id },
            {
              $set: {
                checkedAt: acceptedAt,
                fetchedAt: acceptedAt,
                etag: response.etag,
                modified: response.modified,
                error: rejected ? 'PARTIAL_FEED' : null,
                accepted: parsed?.articles.length ?? (releases.length || state?.accepted || 0),
                rejected,
                policyVersion,
              },
            },
            { upsert: true, session },
          );
          await guard(session);
          signal.throwIfAborted();
        });
        stats.accepted++;
        if (rejected) stats.stale++;
      } catch (error) {
        signal.throwIfAborted();
        await guard();
        stats.missing++;
        await this.domain.auth.connection.transaction(async (session) => {
          await guard(session);
          await this.models.Source.updateOne(
            { _id: provider.id },
            { $set: { checkedAt: this.now(), error: 'FEED_UNAVAILABLE' } },
            { upsert: true, session },
          );
          await guard(session);
        });
        void error; // Raw XML/provider error bodies are never persisted or logged.
      } finally {
        stats.providerMs += Math.max(0, observation.elapsed);
      }
    }
    await this.housekeeping(stats, guard);
  }
  async housekeeping(stats: JobStats, guard: (session?: ClientSession) => Promise<void>) {
    await guard();
    const ids = (
      await this.models.Article.find({ expiresAt: { $lte: this.now() } })
        .sort({ expiresAt: 1, _id: 1 })
        .limit(100)
        .select('_id')
        .lean()
    ).map((r) => r._id);
    if (ids.length)
      await this.domain.auth.connection.transaction(async (session) => {
        await guard(session);
        stats.cleaned += (
          await this.models.Article.deleteMany(
            { _id: { $in: ids }, expiresAt: { $lte: this.now() } },
            { session },
          )
        ).deletedCount;
        await guard(session);
      });
  }
  private async scope(identity: Identity, q: NewsQuery) {
    const portfolio = q.portfolioId ?? (await this.domain.portfolios(identity))[0]?.id;
    const held = portfolio
      ? await this.domain.newsScope(identity, portfolio)
      : { revision: 0, instruments: [] };
    return {
      held: held.instruments,
      fingerprint: hash(
        JSON.stringify([
          identity.user._id.toHexString(),
          identity.user.authVersion,
          portfolio ?? null,
          held.revision,
          held.instruments,
          q.view,
          normalize(q.query),
          q.source ?? null,
          q.countries.split(',').filter(Boolean).sort(),
          q.topics.split(',').filter(Boolean).sort(),
          q.limit,
        ]),
      ),
    };
  }
  async sources(economic = false) {
    const rows = await this.models.Source.find({
      _id: { $in: this.providers.map((p) => p.id) },
    }).lean();
    return this.providers
      .filter((p) => Boolean(p.economic) === economic)
      .map((provider) => {
        const row = rows.find((r) => r._id === provider.id);
        return {
          id: provider.id,
          name: provider.name,
          enabled: provider.enabled,
          status: !provider.enabled
            ? ('disabled' as const)
            : row?.error === 'PARTIAL_FEED'
              ? ('partial' as const)
              : row?.error
                ? ('unavailable' as const)
                : !row?.fetchedAt
                  ? ('never' as const)
                  : this.now().getTime() - row.fetchedAt.getTime() > 15 * 60000
                    ? ('stale' as const)
                    : ('fresh' as const),
          reason:
            provider.reason ??
            (row?.error === 'PARTIAL_FEED'
              ? 'Some feed items were invalid; valid headlines retained.'
              : row?.error
                ? 'The source could not be checked. Previous headlines are retained.'
                : null),
          checkedAt: row?.checkedAt?.toISOString() ?? null,
          fetchedAt: row?.fetchedAt?.toISOString() ?? null,
        };
      });
  }
  async page(identity: Identity, input: NewsQuery) {
    const q = NewsQuery.parse(input),
      scope = await this.scope(identity, q);
    let cursor: z.infer<typeof cursorSchema> | null = null;
    if (q.cursor) {
      try {
        const parts = q.cursor.split('.');
        if (parts.length !== 2) throw new Error();
        const [payload, signature] = parts as [string, string];
        const expected = createHmac('sha256', this.env.REFRESH_TOKEN_SECRET)
          .update('news-cursor\0' + payload)
          .digest();
        const supplied = Buffer.from(signature, 'base64url');
        if (supplied.length !== expected.length || !timingSafeEqual(expected, supplied))
          throw new Error();
        cursor = cursorSchema.parse(JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')));
        if (
          cursor.scope !== scope.fingerprint ||
          cursor.expires <= this.now().getTime() ||
          new Date(cursor.asOf) > this.now()
        )
          throw new Error();
      } catch {
        throw changed();
      }
    }
    const asOf = cursor?.asOf ?? this.now().toISOString(),
      fixture = Boolean(this.env.LOCAL_FIXTURE_MODE || this.env.DEMO_MODE);
    const filter: Record<string, unknown> = {
      fixture,
      sourceId: {
        $in: this.providers
          .filter((p) => p.enabled && (!q.source || p.id === q.source))
          .map((p) => p.id),
      },
      expiresAt: { $gt: this.now() },
      publishedAt: { $lte: new Date(asOf) },
      ingestedAt: { $lte: new Date(asOf) },
    };
    if (q.view === 'portfolio') filter['instruments'] = { $in: scope.held };
    const clauses: Record<string, unknown>[] = [];
    for (const field of ['countries', 'topics'] as const)
      if (q[field]) {
        const selected = q[field].split(',');
        const unknown = selected.includes(field === 'countries' ? 'unknown' : 'uncategorized');
        clauses.push(
          unknown
            ? { $or: [{ [field]: { $in: selected } }, { [field]: { $exists: false } }] }
            : { [field]: { $in: selected } },
        );
      }
    if (clauses.length) filter['$and'] = clauses;
    if (q.query) {
      const literal = normalize(q.query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter['$or'] = [
        { headline: { $regex: literal, $options: 'i' } },
        { snippet: { $regex: literal, $options: 'i' } },
      ];
    }
    const pipeline: Parameters<typeof this.models.Article.aggregate>[0] = [
      { $match: filter },
      {
        $addFields: {
          rank:
            q.view === 'for-you'
              ? { $size: { $setIntersection: ['$instruments', scope.held] } }
              : { $literal: 0 },
        },
      },
      ...(cursor
        ? [
            {
              $match: {
                $or: [
                  { rank: { $lt: cursor.rank } },
                  { rank: cursor.rank, publishedAt: { $lt: new Date(cursor.date) } },
                  {
                    rank: cursor.rank,
                    publishedAt: new Date(cursor.date),
                    _id: { $gt: cursor.id },
                  },
                ],
              },
            },
          ]
        : []),
      { $sort: { rank: -1, publishedAt: -1, _id: 1 } },
      { $limit: q.limit + 1 },
    ];
    const rows = await this.models.Article.aggregate(pipeline).option({ maxTimeMS: 2000 }).exec();
    const items = rows.slice(0, q.limit).map((row) => this.article(row, scope.held));
    let nextCursor: string | null = null;
    if (rows.length > q.limit) {
      const last = rows[q.limit - 1]!;
      const payload = Buffer.from(
        JSON.stringify({
          scope: scope.fingerprint,
          asOf,
          expires: cursor?.expires ?? this.now().getTime() + 10 * 60000,
          rank: last.rank,
          date: last.publishedAt.toISOString(),
          id: last._id,
        }),
      ).toString('base64url');
      nextCursor =
        payload +
        '.' +
        createHmac('sha256', this.env.REFRESH_TOKEN_SECRET)
          .update('news-cursor\0' + payload)
          .digest('base64url');
    }
    return NewsPage.parse({
      items,
      nextCursor,
      asOf,
      fixture,
      sources: await this.sources(),
      methodology:
        'Market shows general headlines. Portfolio requires a currently held canonical instrument match. For You orders by distinct owned instrument matches, then publication time and ID. Text matching can miss or ambiguously associate issuer news; tags are not recommendations. No sentiment/LLM ranking, full articles or valuation calculations.',
    });
  }
  private article(row: Record<string, unknown>, held: readonly string[]) {
    const instruments = row['instruments'] as string[],
      relevantInstruments = instruments.filter((id) => held.includes(id));
    return NewsArticle.parse({
      id: row['_id'],
      headline: row['headline'],
      snippet: row['snippet'],
      url: row['url'],
      sourceId: row['sourceId'],
      source: row['source'],
      publishedAt: (row['publishedAt'] as Date).toISOString(),
      ingestedAt: (row['ingestedAt'] as Date).toISOString(),
      instruments,
      relevantInstruments,
      relevance: relevantInstruments.length,
      fixture: row['fixture'],
      countries: row['countries'] ?? ['unknown'],
      topics: row['topics'] ?? ['uncategorized'],
      classification:
        row['classification'] ?? 'Classification unavailable for retained legacy metadata.',
    });
  }
  async detail(identity: Identity, id: string, input: { portfolioId?: string }) {
    const scope = await this.scope(identity, NewsQuery.parse(NewsDetailQuery.parse(input)));
    if (!/^[a-f0-9]{64}$/.test(id)) throw unavailable();
    const row = await this.models.Article.findOne({
      _id: id,
      sourceId: { $in: this.providers.filter((p) => p.enabled).map((p) => p.id) },
      fixture: Boolean(this.env.LOCAL_FIXTURE_MODE || this.env.DEMO_MODE),
      expiresAt: { $gt: this.now() },
    }).lean();
    if (!row) throw unavailable();
    return NewsDetail.parse({
      article: this.article(row, scope.held),
      sources: await this.sources(),
      asOf: this.now().toISOString(),
    });
  }
  async economic(input: z.infer<typeof EconomicQuery>) {
    const q = EconomicQuery.parse(input),
      fixture = Boolean(this.env.LOCAL_FIXTURE_MODE || this.env.DEMO_MODE);
    const active = this.providers.filter((p) => p.enabled && p.economic).map((p) => p.id);
    const rows = await this.models.Release.find({ fixture }).sort({ _id: 1 }).limit(4).lean();
    const items = rows
      .map((row) => EconomicRelease.parse({ ...row.metadata, value: row.value.toString() }))
      .filter(
        (r) =>
          active.includes(r.sourceId) &&
          (!q.countries || q.countries.split(',').includes(r.country)) &&
          (!q.topics || q.topics.split(',').includes(r.topic)),
      );
    return EconomicPage.parse({
      items,
      sources: await this.sources(true),
      fixture,
      asOf: this.now().toISOString(),
      methodology:
        'Latest observed official US BLS values, not forecasts or original-release vintages. Period and seasonal adjustment are metric-specific. Reported time is the source feed update; observation time is Folio retrieval. Values may be revised by BLS; only latest validated observations are retained. Feed freshness is separate from the monthly reference period. No portfolio calculation, consensus or surprise.',
    });
  }
}
