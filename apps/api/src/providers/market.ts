import type { FxProvenance, Instrument, MarketMetrics, DiscoveryCapability } from '@folio/shared';
import type { z } from 'zod';
import type { CurrentFx, Quote } from '../services/financial/valuation.ts';
export interface PriceHistory {
  status: 'available' | 'unavailable';
  reason: string | null;
  label: string;
  points: { date: string; price: string }[];
  source: string | null;
  fixture: boolean;
}
export interface MarketGateway {
  discover?(
    query: string,
    directoryOnly?: boolean,
  ): Promise<{ instruments: Instrument[]; providers: z.infer<typeof DiscoveryCapability>[] }>;
  metrics?(instrument: Instrument): Promise<MarketMetrics | null>;
  canDisplayObservation?(instrument: Instrument, source: string): boolean;
  capability?(instrument: Instrument): {
    quotes: boolean;
    closes: boolean;
    display?: boolean;
    reason: string | null;
  };
  refreshQuotes?(instruments: readonly Instrument[], signal?: AbortSignal): Promise<Quote[]>;
  quotes(instruments: readonly Instrument[]): Promise<Quote[]>;
  rates(currencies: readonly string[], baseCurrency: string): Promise<Record<string, CurrentFx>>;
  historicalFx(
    currency: string,
    baseCurrency: string,
    tradingDate: string,
  ): Promise<FxProvenance | null>;
  historicalFxForCommit?(
    currency: string,
    baseCurrency: string,
    tradingDate: string,
  ): Promise<{ fx: FxProvenance; stale: boolean } | null>;
  history(instrument: Instrument): Promise<PriceHistory>;
}
