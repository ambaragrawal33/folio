import { Schema } from 'mongoose';
import type { Connection, InferSchemaType, Model } from 'mongoose';
const articleSchema = new Schema(
  {
    _id: { type: String, required: true },
    canonicalUrl: { type: String, required: true },
    titleHash: { type: String, required: true },
    headline: { type: String, required: true },
    snippet: { type: String, default: null },
    url: { type: String, required: true },
    sourceId: { type: String, required: true },
    source: { type: String, required: true },
    publishedAt: { type: Date, required: true },
    ingestedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    instruments: { type: [String], required: true },
    fixture: { type: Boolean, required: true },
    countries: { type: [String], default: ['unknown'] },
    topics: { type: [String], default: ['uncategorized'] },
    classification: {
      type: String,
      default: 'Classification unavailable for retained legacy metadata.',
    },
  },
  { strict: 'throw' },
);
articleSchema.index({ canonicalUrl: 1 }, { unique: true });
articleSchema.index({ titleHash: 1 }, { unique: true });
articleSchema.index({ publishedAt: -1, _id: 1 });
articleSchema.index({ sourceId: 1, publishedAt: -1, _id: 1 });
articleSchema.index({ instruments: 1, publishedAt: -1, _id: 1 });
articleSchema.index({ expiresAt: 1 });
articleSchema.index({ countries: 1, publishedAt: -1, _id: 1 });
articleSchema.index({ topics: 1, publishedAt: -1, _id: 1 });
const releaseSchema = new Schema(
  {
    _id: { type: String, required: true },
    value: { type: Schema.Types.Decimal128, required: true },
    metadata: { type: Schema.Types.Mixed, required: true },
    reportedAt: { type: Date, required: true },
    period: { type: String, required: true },
    fixture: { type: Boolean, required: true },
  },
  { strict: 'throw' },
);
const sourceSchema = new Schema(
  {
    _id: { type: String, required: true },
    checkedAt: { type: Date, default: null },
    fetchedAt: { type: Date, default: null },
    etag: { type: String, default: null },
    modified: { type: String, default: null },
    error: { type: String, default: null },
    accepted: { type: Number, default: 0 },
    rejected: { type: Number, default: 0 },
    policyVersion: { type: Number, default: 0 },
  },
  { strict: 'throw' },
);
export function newsModels(connection: Connection) {
  return {
    Release:
      connection.models['EconomicRelease'] ??
      connection.model('EconomicRelease', releaseSchema, 'economic_releases'),
    Article:
      connection.models['NewsArticle'] ?? connection.model('NewsArticle', articleSchema, 'news'),
    Source:
      connection.models['NewsSource'] ??
      connection.model('NewsSource', sourceSchema, 'news_sources'),
  } as {
    Release: Model<InferSchemaType<typeof releaseSchema>>;
    Article: Model<InferSchemaType<typeof articleSchema>>;
    Source: Model<InferSchemaType<typeof sourceSchema>>;
  };
}
