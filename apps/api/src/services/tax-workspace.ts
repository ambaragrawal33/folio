import { TaxWorkspace, TAX_RULES_VERSION } from '@folio/shared';
import type {
  TaxProfile,
  TaxProfileState,
  DomainExport,
  Instrument,
  Quote,
  TaxGainRow,
} from '@folio/shared';
import type { z } from 'zod';
import { replayLedger } from './financial/ledger.ts';
import type { EconomicRecord, FifoConsumption } from './financial/ledger.ts';
import { decimal, serialize } from './financial/decimal.ts';
import type { Money } from './financial/decimal.ts';
import { estimateIndiaTax, isLongTerm } from './financial/india-tax.ts';
import type { TaxIncome, TaxBucket } from './financial/india-tax.ts';

const day = (r: EconomicRecord) =>
  r.indiaDate ??
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(r.effectiveAt));
const zeroIncome = (): TaxIncome => ({
  st20: '0',
  stSlab: '0',
  ltEligible: '0',
  ltOther: '0',
  vda: '0',
  dividends: '0',
});
export function taxWorkspace(
  data: DomainExport,
  instruments: Instrument[],
  quotes: z.infer<typeof Quote>[],
  state: z.infer<typeof TaxProfileState>,
  now: Date,
  scopes: ReadonlyMap<string, string>,
) {
  const profile = state.profile,
    today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  const realized: TaxGainRow[] = [],
    lots: TaxGainRow[] = [],
    reasons = new Set<string>();
  const annotations = new Map(profile?.annotations.map((a) => [a.transactionId, a]) ?? []);
  const classification = new Map(profile?.classifications.map((a) => [a.instrumentId, a]) ?? []);
  const instrumentMap = new Map(instruments.map((i) => [i.id, i]));
  const inYear = (date: string) => date >= '2026-04-01' && date <= '2027-03-31';
  if (!inYear(today))
    reasons.add(
      'Sell-today estimates require rules for the current tax year. This rule pack covers 2026–27 only.',
    );
  const amount = (r: EconomicRecord): Money | null => {
    const a = annotations.get(r.id);
    if (a?.amountInr !== undefined) return decimal(a.amountInr);
    if (r.currency !== 'INR' || ('fees' in r && !decimal(r.fees).isZero() && r.type === 'BUY'))
      return null;
    return r.type === 'SPLIT'
      ? decimal('0')
      : r.type === 'DIVIDEND'
        ? decimal(r.grossAmount)
        : decimal(r.price).times(r.quantity);
  };
  function bucket(
    i: Instrument | undefined,
    buy: EconomicRecord,
    saleDate: string,
  ): { bucket: TaxBucket | null; term: TaxGainRow['term']; reason: string | null; rate: string } {
    const c = i ? classification.get(i.id) : undefined;
    if (!i || !c || c.category === 'unsupported')
      return {
        bucket: null,
        term: 'unknown',
        reason: 'Confirm the asset’s tax classification.',
        rate: 'Unavailable',
      };
    if (c.category === 'vda')
      return {
        bucket: 'vda',
        term: 'vda',
        reason: null,
        rate: '30% · no holding-period concession',
      };
    const long = isLongTerm(day(buy), saleDate, c.category === 'foreign' ? 24 : 12);
    if (c.category === 'equity-stt') {
      if (day(buy) < '2018-02-01')
        return {
          bucket: null,
          term: long ? 'long' : 'short',
          reason: 'Pre-February-2018 equity needs grandfathered tax-basis support.',
          rate: 'Unavailable',
        };
      return {
        bucket: long ? 'ltEligible' : 'st20',
        term: long ? 'long' : 'short',
        reason: null,
        rate: long ? '12.5% · shared ₹1.25 lakh threshold' : '20%',
      };
    }
    if (c.category === 'debt-fund' && day(buy) >= '2023-04-01')
      return {
        bucket: 'stSlab',
        term: 'short',
        reason: null,
        rate: 'Income slab · specified debt fund',
      };
    return {
      bucket: long ? 'ltOther' : 'stSlab',
      term: long ? 'long' : 'short',
      reason: null,
      rate: long ? '12.5%' : 'Income slab',
    };
  }
  const dividends: { value: Money | null; id: string }[] = [];
  for (const portfolio of data.portfolios) {
    const rows = data.ledger.filter((l) => scopes.get(l.record.id) === portfolio.id);
    const records = rows.map((l) => l.record),
      voids = rows.flatMap((l) => (l.void ? [l.void] : []));
    const trace: FifoConsumption[] = [];
    const projection = replayLedger(records, voids, now.toISOString(), (v) => trace.push(v));
    const recordMap = new Map(records.map((r) => [r.id, r]));
    const voided = new Set(voids.map((v) => v.transactionId));
    const costs = new Map<string, Money | null>(
      records.filter((r) => r.type === 'BUY' && !voided.has(r.id)).map((r) => [r.id, amount(r)]),
    );
    const splitProblems = new Set(
      records
        .filter(
          (r) =>
            r.type === 'SPLIT' &&
            !voided.has(r.id) &&
            annotations.get(r.id)?.splitKind !== 'stock-split',
        )
        .map((r) => r.instrumentId),
    );
    const make = (
      buy: EconomicRecord,
      id: string,
      date: string,
      qty: string,
      cost: Money | null,
      proceeds: Money | null,
      fees: Money | null,
      source: string,
      asOf: string | null,
      freshness: TaxGainRow['freshness'],
      fixture: boolean,
    ): TaxGainRow => {
      const i = instrumentMap.get(buy.instrumentId),
        b = bucket(i, buy, date);
      const problem = splitProblems.has(buy.instrumentId)
        ? 'Confirm stock-split treatment. Bonus tax lots are not supported.'
        : (b.reason ??
          (cost === null
            ? 'Add the acquisition’s allowable INR tax cost and source.'
            : proceeds === null
              ? 'Add a sourced INR tax amount / conversion.'
              : fees === null
                ? 'Separate deductible sale expenses from STT and withholding.'
                : null));
      return {
        id,
        portfolioId: portfolio.id,
        portfolioName: portfolio.name,
        instrumentId: buy.instrumentId,
        symbol: i?.symbol ?? buy.instrumentId,
        acquisitionId: buy.id,
        acquiredDate: day(buy),
        date,
        quantity: qty,
        term: b.term,
        bucket: b.bucket,
        proceeds: proceeds === null ? null : serialize(proceeds),
        cost: cost === null ? null : serialize(cost),
        fees: fees === null ? null : serialize(fees),
        gain:
          problem || proceeds === null || cost === null || fees === null
            ? null
            : serialize(proceeds.minus(fees).minus(cost)),
        indicativeRate: b.rate,
        reason: problem,
        source,
        asOf,
        freshness,
        fixture,
      };
    };
    const allocations = new Map<
      string,
      { quantity: Money; gross: Money | null; fees: Money | null }
    >();
    for (const t of trace) {
      const buy = recordMap.get(t.acquisitionId)!,
        sale = recordMap.get(t.saleId)!;
      if (sale.type !== 'SELL') continue;
      const before = costs.get(buy.id) ?? null;
      const consumed =
        before === null
          ? null
          : decimal(t.quantity).equals(t.lotQuantityBefore)
            ? before
            : before.times(t.quantity).div(t.lotQuantityBefore);
      costs.set(buy.id, before === null || consumed === null ? null : before.minus(consumed));
      if (!inYear(day(sale))) continue;
      const gross = amount(sale),
        annotation = annotations.get(sale.id),
        category = classification.get(buy.instrumentId)?.category;
      // VDA cannot deduct disposal fees. Recorded withholding/STT is never assumed deductible.
      const fullFees =
        category === 'vda'
          ? decimal('0')
          : annotation?.deductibleFeesInr !== undefined
            ? decimal(annotation.deductibleFeesInr)
            : decimal(sale.fees).isZero()
              ? decimal('0')
              : null;
      const remaining = allocations.get(sale.id) ?? {
        quantity: decimal(sale.quantity),
        gross,
        fees: fullFees,
      };
      const take = (value: Money | null) =>
        value === null
          ? null
          : decimal(t.quantity).equals(remaining.quantity)
            ? value
            : value.times(t.quantity).div(remaining.quantity);
      const proceeds = take(remaining.gross),
        disposalFees = take(remaining.fees);
      allocations.set(sale.id, {
        quantity: remaining.quantity.minus(t.quantity),
        gross:
          remaining.gross === null || proceeds === null ? null : remaining.gross.minus(proceeds),
        fees:
          remaining.fees === null || disposalFees === null
            ? null
            : remaining.fees.minus(disposalFees),
      });
      realized.push(
        make(
          buy,
          sale.id,
          day(sale),
          t.quantity,
          consumed,
          proceeds,
          disposalFees,
          annotation?.reference ??
            (sale.currency === 'INR'
              ? 'Recorded INR consideration'
              : 'Tax INR conversion required'),
          sale.effectiveAt,
          'recorded',
          sale.fx.source === 'local-fixture' || sale.fx.source === 'demo-fixture',
        ),
      );
    }
    for (const p of projection.positions)
      for (const lot of p.lots) {
        const buy = recordMap.get(lot.transactionId)!,
          quote = quotes.find(
            (q) => q.instrumentId === p.instrumentId && q.currency === p.currency,
          ),
          c = classification.get(p.instrumentId);
        const fx =
          p.currency === 'INR'
            ? decimal('1')
            : c?.saleFx && c.saleFx.date <= today
              ? decimal(c.saleFx.rate)
              : null;
        const proceeds = quote && fx ? decimal(quote.price).times(lot.quantity).times(fx) : null;
        let row = make(
          buy,
          'sale-today:' + portfolio.id + ':' + p.instrumentId,
          today,
          lot.quantity,
          costs.get(buy.id) ?? null,
          proceeds,
          decimal('0'),
          quote
            ? quote.source +
                (p.currency === 'INR' ? '' : ' · Tax FX: ' + (c?.saleFx?.reference ?? 'required'))
            : 'No permitted quote',
          quote?.asOf ?? null,
          quote?.status ?? 'missing',
          quote?.fixture ?? false,
        );
        if (!quote) row = { ...row, gain: null, reason: 'Current quote unavailable.' };
        else if (quote.status === 'stale')
          row = {
            ...row,
            gain: null,
            reason: 'Current quote is stale. Refresh before estimating a sale.',
          };
        lots.push(row);
      }
    for (const r of records)
      if (
        r.type === 'DIVIDEND' &&
        !voided.has(r.id) &&
        inYear(day(r)) &&
        r.effectiveAt <= now.toISOString()
      )
        dividends.push({ value: amount(r), id: r.id });
  }
  if (!profile) reasons.add('Set up your tax profile to estimate liability.');
  const realizedProblems = realized.filter((r) => r.reason).map((r) => r.symbol + ': ' + r.reason);
  for (const reason of realizedProblems) reasons.add(reason);
  for (const d of dividends)
    if (d.value === null)
      reasons.add('Add the gross INR tax amount for foreign dividend ' + d.id + '.');
  function income(rows: TaxGainRow[]): TaxIncome {
    const result = zeroIncome(),
      vdaSales = new Map<string, Money>();
    for (const r of rows)
      if (r.gain !== null && r.bucket) {
        if (r.bucket === 'vda')
          vdaSales.set(r.id, (vdaSales.get(r.id) ?? decimal('0')).plus(r.gain));
        else result[r.bucket] = serialize(decimal(result[r.bucket]).plus(r.gain));
      }
    result.vda = serialize(
      [...vdaSales.values()].reduce((sum, g) => sum.plus(g.isPositive() ? g : '0'), decimal('0')),
    );
    result.dividends = serialize(
      dividends.reduce((sum, d) => sum.plus(d.value ?? '0'), decimal('0')),
    );
    return result;
  }
  const realizedComplete =
    Boolean(profile) && realizedProblems.length === 0 && dividends.every((d) => d.value !== null);
  const realizedTotals = realizedComplete
    ? estimateIndiaTax(profile as TaxProfile, income(realized))
    : null;
  const sellTodayTotals =
    realizedComplete && inYear(today) && lots.every((l) => !l.reason)
      ? estimateIndiaTax(profile as TaxProfile, income([...realized, ...lots]))
      : null;
  if (realizedTotals?.reason) reasons.add(realizedTotals.reason);
  for (const l of lots) if (l.reason) reasons.add(l.symbol + ': ' + l.reason);
  if (sellTodayTotals?.reason) reasons.add(sellTodayTotals.reason);
  const inputs = data.ledger.map((l) => ({
    id: l.record.id,
    instrumentId: l.record.instrumentId,
    type: l.record.type,
    date: day(l.record),
    currency: l.record.currency,
    gross:
      l.record.type === 'SPLIT'
        ? '0'
        : l.record.type === 'DIVIDEND'
          ? l.record.grossAmount
          : serialize(decimal(l.record.price).times(l.record.quantity)),
    fees: 'fees' in l.record ? l.record.fees : '0',
    voided: !!l.void,
  }));
  return TaxWorkspace.parse({
    year: 2026,
    checkedAt: now.toISOString(),
    rulesVersion: TAX_RULES_VERSION,
    profile: state,
    portfolioCount: data.portfolios.length,
    complete: reasons.size === 0,
    reasons: [...reasons],
    realized,
    lots,
    realizedTotals,
    sellTodayTotals,
    incrementalSellTax:
      realizedTotals?.total !== null &&
      realizedTotals?.total !== undefined &&
      sellTodayTotals?.total !== null &&
      sellTodayTotals?.total !== undefined
        ? serialize(decimal(sellTodayTotals.total).minus(realizedTotals.total))
        : null,
    instruments,
    inputs,
  });
}
