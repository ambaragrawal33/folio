import type { NewsCountry, NewsTopic } from '@folio/shared';
import type { z } from 'zod';
import { normalize } from './content.ts';
type Country = z.infer<typeof NewsCountry>;
type Topic = z.infer<typeof NewsTopic>;
const countries: Readonly<Record<Exclude<Country, 'unknown'>, RegExp>> = {
  US: /\b(?:united states|us economy|us inflation|us employment|american economy)\b|(?:^|\W)u\.s\.(?=\s|$)/i,
  IN: /\b(?:india|indian economy|indian stocks)\b/i,
  GB: /\b(?:united kingdom|uk economy|british economy|bank of england)\b/i,
  CA: /\b(?:canada|canadian economy)\b/i,
  JP: /\b(?:japan|japanese economy)\b/i,
  CN: /\b(?:china|chinese economy)\b/i,
  DE: /\b(?:germany|german economy)\b/i,
  AU: /\b(?:australia|australian economy)\b/i,
};
const topics: Readonly<Record<Exclude<Topic, 'uncategorized'>, RegExp>> = {
  tech: /\b(?:artificial intelligence|deepfakes?|cybersecurity|technology|semiconductors?|software|robotics|quantum|ai)\b/i,
  business:
    /\b(?:business|corporate|companies|mergers?|acquisitions?|competition|antitrust|bank merger)\b/i,
  finance:
    /\b(?:banks?|banking|finance|financial|funds?|securities|capital markets?|lending|deposits?)\b/i,
  stocks:
    /\b(?:stock market|equities|equity market|share prices|earnings report|exchange[- ]traded funds?)\b/i,
  bonds:
    /\b(?:bond market|bond yields?|treasury (?:securities|yields?|bonds?)|fixed income|government bonds?|corporate bonds?)\b/i,
  employment:
    /\b(?:employment|unemployment|payrolls?|labor market|labour market|job market|jobs report)\b/i,
  inflation: /\b(?:inflation|consumer price index|cpi|price pressures)\b/i,
  crypto:
    /\b(?:bitcoin|ethereum|solana|crypto|cryptocurrencies|cryptocurrency|stablecoins?|digital assets?)\b/i,
  'monetary-policy':
    /\b(?:monetary policy|federal open market committee|federal funds rate|fomc|interest[- ]rate decision)\b/i,
};
export function classify(
  headline: string,
  snippet: string | null,
  nationalTopic?: 'inflation' | 'employment',
  assetClasses: readonly string[] = [],
  source?: string,
) {
  const text = normalize(headline + ' ' + (snippet ?? ''));
  const foundCountries: Country[] = Object.entries(countries)
    .filter(([, pattern]) => pattern.test(text))
    .map(([id]) => id as Country);
  const foundTopics: Topic[] = Object.entries(topics)
    .filter(([, pattern]) => pattern.test(text))
    .map(([id]) => id as Topic);
  if (source === 'bitcoin-core') foundTopics.push('crypto');
  if (source === 'sec' || source === 'federal-reserve') foundTopics.push('finance');
  if (source === 'ftc') foundTopics.push('business');
  if (
    source === 'nist' &&
    /\b(?:privacy framework|nanoscale|computing|digital|cyber|internet|wireless)\b/i.test(text)
  )
    foundTopics.push('tech');
  if (source === 'federal-reserve' && foundTopics.includes('monetary-policy'))
    foundCountries.push('US');
  if (assetClasses.some((c) => c === 'equity' || c === 'etf')) foundTopics.push('stocks');
  if (assetClasses.includes('crypto')) foundTopics.push('crypto');
  if (nationalTopic) {
    foundCountries.push('US');
    foundTopics.push(nationalTopic);
  }
  return {
    countries: foundCountries.length ? [...new Set(foundCountries)].sort() : ['unknown'],
    topics: foundTopics.length ? [...new Set(foundTopics)].sort() : ['uncategorized'],
    classification: nationalTopic
      ? 'v1: verified US national BLS program scope plus conservative explicit headline/snippet terms; not publisher nationality.'
      : 'v2: release subject, explicit headline/snippet terms and verified instrument asset classes; not publisher nationality or inferred instrument domicile. Unknown when unsupported.',
  };
}
