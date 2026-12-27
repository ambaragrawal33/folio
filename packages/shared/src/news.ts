import { z } from 'zod';
export const NewsView = z.enum(['for-you', 'market', 'portfolio']);
export const NewsSourceId = z.enum([
  'yahoo',
  'marketwatch',
  'investing',
  'wsj',
  'bloomberg',
  'federal-reserve',
  'bls-cpi',
  'bls-employment',
  'bls-cpi-data',
  'bls-payroll-data',
  'bls-unemployment-data',
  'sec',
  'nist',
  'ftc',
  'bitcoin-core',
  'local-fixture',
]);
const ArticleSourceId = NewsSourceId.exclude([
  'bls-cpi-data',
  'bls-payroll-data',
  'bls-unemployment-data',
]);
const EconomicSourceId = NewsSourceId.extract([
  'bls-cpi-data',
  'bls-payroll-data',
  'bls-unemployment-data',
]);
export const NewsCountry = z.enum(['US', 'IN', 'GB', 'CA', 'JP', 'CN', 'DE', 'AU', 'unknown']);
export const NewsTopic = z.enum([
  'tech',
  'finance',
  'business',
  'stocks',
  'bonds',
  'employment',
  'inflation',
  'crypto',
  'monetary-policy',
  'uncategorized',
]);
export const countryLabels: Record<z.infer<typeof NewsCountry>, string> = {
  US: 'United States',
  IN: 'India',
  GB: 'United Kingdom',
  CA: 'Canada',
  JP: 'Japan',
  CN: 'China',
  DE: 'Germany',
  AU: 'Australia',
  unknown: 'Unknown',
};
export const topicLabels: Record<z.infer<typeof NewsTopic>, string> = {
  tech: 'Tech',
  finance: 'Finance',
  business: 'Business',
  stocks: 'Stocks / equities',
  bonds: 'Bonds / fixed income',
  employment: 'Employment / jobs',
  inflation: 'Inflation / prices',
  crypto: 'Crypto',
  'monetary-policy': 'Monetary policy',
  uncategorized: 'Uncategorized',
};
const selections = <T extends z.ZodEnum>(schema: T) =>
  z
    .array(schema)
    .max(schema.options.length)
    .refine((v) => new Set(v).size === v.length, 'Duplicate filter')
    .default([]);
export const NewsFilters = z.strictObject({
  countries: selections(NewsCountry),
  topics: selections(NewsTopic),
});
// A comma-separated scalar avoids ambiguous nested/array Express query parsing.
const filterInput = <T extends z.ZodEnum>(schema: T) =>
  z
    .string()
    .max(180)
    .refine((v) => selections(schema).safeParse(v ? v.split(',') : []).success, 'Invalid filter')
    .default('');
export const NewsQuery = z.strictObject({
  view: NewsView.default('for-you'),
  query: z.string().trim().max(100).default(''),
  source: ArticleSourceId.optional(),
  portfolioId: z.string().min(1).max(100).optional(),
  countries: filterInput(NewsCountry),
  topics: filterInput(NewsTopic),
  cursor: z.string().min(1).max(1500).optional(),
  limit: z.coerce.number().int().min(1).max(30).default(20),
});
export const NewsArticle = z.strictObject({
  id: z.string().regex(/^[a-f0-9]{64}$/),
  headline: z.string().min(1).max(500),
  snippet: z.string().max(300).nullable(),
  url: z.url().refine((v) => new URL(v).protocol === 'https:'),
  sourceId: ArticleSourceId,
  source: z.string().min(1).max(100),
  publishedAt: z.iso.datetime(),
  ingestedAt: z.iso.datetime(),
  instruments: z.array(z.string().max(60)).max(30),
  relevantInstruments: z.array(z.string().max(60)).max(30),
  relevance: z.number().int().min(0).max(30),
  fixture: z.boolean(),
  countries: z.array(NewsCountry).min(1).max(9),
  topics: z.array(NewsTopic).min(1).max(10),
  classification: z.string().max(300),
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
  sources: z.array(NewsSource).max(12),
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
export const EconomicQuery = z.strictObject({
  countries: filterInput(NewsCountry),
  topics: filterInput(NewsTopic),
});
export const EconomicMetric = z.enum([
  'cpi-monthly',
  'cpi-yearly',
  'payroll-change',
  'unemployment-rate',
]);
export const EconomicRelease = z.strictObject({
  metric: EconomicMetric,
  label: z.string().max(100),
  country: z.literal('US'),
  topic: z.enum(['inflation', 'employment']),
  value: z
    .string()
    .regex(/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/)
    .max(40),
  unit: z.enum(['percent', 'jobs']),
  period: z.string().regex(/^\d{4}-(?:0[1-9]|1[0-2])$/),
  comparisonPeriod: z
    .string()
    .regex(/^\d{4}-(?:0[1-9]|1[0-2])$/)
    .nullable(),
  seriesId: z.string().max(30),
  basis: z.string().max(100),
  adjustment: z.enum(['SA', 'NSA']),
  preliminary: z.boolean(),
  revision: z.enum(['revised', 'not-indicated']),
  reportedAt: z.iso.datetime(),
  observedAt: z.iso.datetime(),
  source: z.string().max(100),
  sourceId: EconomicSourceId,
  sourceUrl: z.url(),
  dataUrl: z.url(),
  fixture: z.boolean(),
});
export const EconomicPage = z.strictObject({
  items: z.array(EconomicRelease).max(4),
  sources: z.array(NewsSource).max(3),
  fixture: z.boolean(),
  asOf: z.iso.datetime(),
  methodology: z.string().max(1000),
});
export type EconomicRelease = z.infer<typeof EconomicRelease>;
