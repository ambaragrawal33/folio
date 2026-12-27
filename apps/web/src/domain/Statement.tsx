import { useMutation } from '@tanstack/react-query';
import { AccountExport } from '@folio/shared';
import type { Valuation } from '@folio/shared';
import { api } from '../auth/client';
import { useSession } from '../auth/session';
import { Button } from '../design-system/primitives';

function csv(rows: string[][]) {
  return (
    '\uFEFF' +
    rows
      .map((row) =>
        row
          .map((value) => {
            const unsafe =
              /^[\s\x00-\x1f]*[=+@-]/.test(value) && !/^-[0-9]+(?:\.[0-9]+)?$/.test(value);
            return '"' + (unsafe ? "'" : '') + value.replaceAll('"', '""') + '"';
          })
          .join(','),
      )
      .join('\r\n')
  );
}
export function holdingsCsv(v: Valuation) {
  return csv([
    [
      'Instrument',
      'Name',
      'Exchange',
      'Units',
      'Native currency',
      'Average cost',
      'Remaining native cost',
      'Accounting currency',
      'Remaining base cost',
      'Realized P&L (base)',
      'Dividend income (base)',
    ],
    ...v.holdings.map((h) => [
      h.instrumentId,
      h.instrument.name,
      h.instrument.exchange,
      h.quantity,
      h.currency,
      h.averageCost ?? '',
      h.localCost,
      h.baseCurrency,
      h.baseCost,
      h.realizedBase,
      h.dividendBase,
    ]),
  ]);
}
export function Statement({
  portfolioId,
  valuation,
}: {
  portfolioId: string;
  valuation?: Valuation;
}) {
  const user = useSession().data?.user;
  const download = useMutation({
    mutationFn: async () => {
      let contents: string;
      if (valuation) contents = holdingsCsv(valuation);
      else {
        const { domain } = await api('/me/export', AccountExport, { format: 'json' });
        if (!domain?.recordPortfolios) throw new Error('Missing ownership mapping');
        const ids = new Set(
          domain.recordPortfolios
            .filter((p) => p.portfolioId === portfolioId)
            .map((p) => p.transactionId),
        );
        const records = domain.ledger.filter((l) => ids.has(l.record.id));
        if (records.length !== ids.size) throw new Error('Incomplete statement');
        contents = csv([
          [
            'Record ID',
            'Status',
            'Date',
            'Type',
            'Instrument',
            'Units',
            'Price',
            'Gross dividend',
            'Split numerator',
            'Split denominator',
            'Fees',
            'Currency',
            'Native cash flow',
            'Base currency',
            'FX rate',
            'FX date',
            'FX source',
            'Void ID',
            'Void date',
            'Void reason',
          ],
          ...records.map(({ record: r, nativeCashFlow, void: removed }) => [
            r.id,
            removed ? 'Voided' : 'Recorded',
            r.indiaDate ?? r.tradingDate,
            r.type,
            r.instrumentId,
            'quantity' in r ? r.quantity : '',
            'price' in r ? r.price : '',
            'grossAmount' in r ? r.grossAmount : '',
            'numerator' in r ? r.numerator : '',
            'denominator' in r ? r.denominator : '',
            'fees' in r ? r.fees : '',
            r.currency,
            nativeCashFlow,
            r.baseCurrency,
            r.fx.rate,
            r.fx.rateDate,
            r.fx.source,
            removed?.id ?? '',
            removed?.recordedAt ?? '',
            removed?.reason ?? '',
          ]),
        ]);
      }
      const url = URL.createObjectURL(new Blob([contents], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download =
        'Folio-' + (valuation ? 'holdings' : 'transactions') + '-' + portfolioId.slice(-6) + '.csv';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    },
  });
  if (!user || user.demoReadonly) return null;
  return (
    <div>
      <Button
        size="Compact"
        title={
          valuation
            ? 'All open positions and FIFO costs, excluding market quotes'
            : 'All portfolio transactions, including voided records'
        }
        disabled={download.isPending}
        onClick={() => download.mutate()}
      >
        {download.isPending ? 'Preparing…' : 'Export CSV'}
      </Button>
      {download.isError && (
        <p role="alert" className="type-caption">
          Export failed. Try again.
        </p>
      )}
    </div>
  );
}
