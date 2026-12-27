import { PortfolioObservation, PortfolioHistory } from '@folio/shared';

export function retainedObservations(points: readonly unknown[], now: Date) {
  const cutoff = now.getTime() - 90 * 86400000;
  const retained = points
    .map((p) => PortfolioObservation.parse(p))
    .filter((p) => Date.parse(p.observedAt) >= cutoff && Date.parse(p.observedAt) <= now.getTime())
    .sort((a, b) => a.observedAt.localeCompare(b.observedAt))
    .slice(-4000);
  // Keep the single Mongo document comfortably below its BSON size ceiling,
  // even when a provider supplies long multi-byte source labels.
  let bytes = 0,
    count = 0;
  for (let i = retained.length - 1; i >= 0; i--) {
    bytes += Buffer.byteLength(JSON.stringify(retained[i]), 'utf8');
    if (bytes > 8 * 1024 * 1024) break;
    count++;
  }
  return count ? retained.slice(-count) : [];
}
export function historyView(
  portfolioId: string,
  currency: string,
  stored: readonly unknown[],
  now: Date,
) {
  const all = retainedObservations(stored, now);
  const points: PortfolioObservation[] = [];
  let prior = -1;
  for (let i = 0, size = Math.min(400, all.length); i < size; i++) {
    const index = size === 1 ? 0 : Math.floor((i * (all.length - 1)) / (size - 1));
    const point = all[index]!;
    points.push({ ...point, gapBefore: all.slice(prior + 1, index).some((p) => p.value === null) });
    prior = index;
  }
  return PortfolioHistory.parse({
    portfolioId,
    currency,
    points,
    retainedCount: all.length,
    startedAt: all[0]?.observedAt ?? null,
  });
}
