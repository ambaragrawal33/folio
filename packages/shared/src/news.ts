import { z } from 'zod';
export const NewsView = z.enum(['for-you', 'market', 'portfolio']);
export const NewsSourceId = z.enum([
  'yahoo',
  'marketwatch',
  'investing',
  'wsj',
  'bloomberg',
  'federal-reserve',
  'local-fixture',
]);
export const NewsQuery = z.strictObject({
  view: NewsView.default('for-you'),
  query: z.string().trim().max(100).default(''),
  source: NewsSourceId.optional(),
  portfolioId: z.string().max(100).optional(),
  cursor: z.string().min(1).max(1500).optional(),
  limit: z.coerce.number().int().min(1).max(30).default(20),
});
export const NewsArticle = z.strictObject({
  id: z.string().regex(/^[a-f0-9]{64}$/),
  headline: z.string().min(1).max(500),
  snippet: z.string().max(300).nullable(),
  url: z.url().refine((v) => new URL(v).protocol === 'https:'),
  sourceId: NewsSourceId,
  source: z.string().min(1).max(100),
  publishedAt: z.iso.datetime(),
  ingestedAt: z.iso.datetime(),
  instruments: z.array(z.string().max(60)).max(30),
  relevantInstruments: z.array(z.string().max(60)).max(30),
  relevance: z.number().int().min(0).max(30),
  fixture: z.boolean(),
});
export const NewsDetailQuery = z.strictObject({ portfolioId: NewsQuery.shape.portfolioId });
export const NewsSource = z.strictObject({
  id: NewsSourceId,
  name: z.string().max(100),
  enabled: z.boolean(),
  status: z.enum(['disabled', 'never', 'fresh', 'stale', 'partial', 'unavailable']),
  reason: z.string().max(300).nullable(),
  checkedAt: z.iso.datetime().nullable(),
  fetchedAt: z.iso.datetime().nullable(),
});
export const NewsPage = z.strictObject({
  items: z.array(NewsArticle).max(30),
  nextCursor: z.string().max(1500).nullable(),
  asOf: z.iso.datetime(),
  fixture: z.boolean(),
  sources: z.array(NewsSource).max(6),
  methodology: z.string().max(1000),
});
export const NewsDetail = z.strictObject({
  article: NewsArticle,
  sources: NewsPage.shape.sources,
  asOf: z.iso.datetime(),
});
export type NewsQuery = z.infer<typeof NewsQuery>;
export type NewsArticle = z.infer<typeof NewsArticle>;
export type NewsSourceId = z.infer<typeof NewsSourceId>;
