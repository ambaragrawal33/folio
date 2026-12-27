import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { TaxWorkspace, TaxProfile, TaxProfileState, TAX_SOURCES } from '@folio/shared';
import type { TaxGainRow } from '@folio/shared';
import { Button, ContentState, FormField } from '../design-system/primitives';
import { api, ApiError } from '../auth/client';
import { useFinancialDisplay } from './client';
import { useSession } from '../auth/session';
import { RollingNumber } from './RollingNumber';
import './tax.css';

const categories = {
  'equity-stt': 'Indian equity / equity-oriented fund · STT conditions met',
  'listed-other': 'Indian listed non-debt ETF · not equity-oriented',
  'debt-fund': 'Specified debt mutual fund / ETF',
  foreign: 'Foreign shares / ETF',
  vda: 'Crypto / virtual digital asset',
  unsupported: 'Other / classification not supported',
};
const initialProfile = (): TaxProfile => ({
  year: 2026,
  regime: 'new',
  age: 'under60',
  residentCapitalInvestor: true,
  completeIncomeDeclared: true,
  otherIncome: '',
  eligibleDeductions: '0',
  paidTaxCredits: '0',
  outside: { st20: '0', stSlab: '0', ltEligible: '0', ltOther: '0', vda: '0' },
  shortLossBroughtForward: '0',
  longLossBroughtForward: '0',
  classifications: [],
  annotations: [],
});
function Metric({ label, value }: { label: string; value: string | null | undefined }) {
  const f = useFinancialDisplay();
  return (
    <div className="portfolio-metric">
      <p className="type-caption text-secondary">{label}</p>
      <p className="type-numeric">
        <RollingNumber value={f.money(value ?? null)} />
      </p>
    </div>
  );
}
function Gains({ rows, kind }: { rows: TaxGainRow[]; kind: 'realized' | 'lots' }) {
  const f = useFinancialDisplay(),
    [page, setPage] = useState(1),
    pages = Math.max(1, Math.ceil(rows.length / 20));
  const current = Math.min(page, pages);
  if (!rows.length)
    return (
      <ContentState>
        {kind === 'realized'
          ? 'No disposals this tax year. Realized gains appear after a confirmed sale.'
          : 'No open lots. Your remaining FIFO lots will appear here.'}
      </ContentState>
    );
  return (
    <>
      <table className="portfolio-table tax-table">
        <caption>
          {kind === 'realized'
            ? 'Realized disposals · FIFO consumption'
            : 'If sold today · remaining FIFO lots'}
        </caption>
        <thead>
          <tr>
            {[
              'Asset / portfolio',
              'Acquired',
              'Date',
              'Units',
              'Tax cost',
              'Proceeds',
              'Gain',
              'Treatment',
            ].map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice((current - 1) * 20, current * 20).map((r) => (
            <tr key={r.id + ':' + r.acquisitionId}>
              <th scope="row" data-label="Asset">
                <span>{r.symbol}</span>
                <span className="type-caption text-secondary">{r.portfolioName}</span>
              </th>
              <td data-label="Acquired">{r.acquiredDate}</td>
              <td data-label="Date">{r.date}</td>
              <td data-label="Units">{f.quantity(r.quantity)}</td>
              <td data-label="Tax cost">{f.money(r.cost)}</td>
              <td data-label="Proceeds">{f.money(r.proceeds)}</td>
              <td data-label="Gain">{f.money(r.gain)}</td>
              <td data-label="Treatment">
                <strong>
                  {r.term === 'vda'
                    ? 'VDA'
                    : r.term === 'long'
                      ? 'Long-term'
                      : r.term === 'short'
                        ? 'Short-term'
                        : 'Needs input'}
                </strong>
                <span className="type-caption text-secondary">{r.indicativeRate}</span>
                <details className="type-caption">
                  <summary>{r.reason ? 'Review inputs' : 'Sources & details'}</summary>
                  {r.reason && <p>{r.reason}</p>}
                  <p>
                    {r.source}
                    {r.asOf ? ' · ' + f.date(r.asOf) : ''}
                  </p>
                  <p>
                    {r.freshness}
                    {r.fixture ? ' · Synthetic fixture' : ''}
                  </p>
                  <p>Acquisition: {r.acquisitionId}</p>
                  <p>Deductible disposal expenses: {f.money(r.fees)}</p>
                </details>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <nav className="portfolio-actions" aria-label="Tax rows">
        <Button disabled={current <= 1} onClick={() => setPage(current - 1)}>
          Previous
        </Button>
        <span className="type-caption">
          Page {current} of {pages} · {rows.length} rows
        </span>
        <Button disabled={current >= pages} onClick={() => setPage(current + 1)}>
          Next
        </Button>
      </nav>
    </>
  );
}
function ProfileEditor({ workspace, onSaved }: { workspace: TaxWorkspace; onSaved: () => void }) {
  const [p, setP] = useState<TaxProfile>(() => workspace.profile.profile ?? initialProfile()),
    [confirmed, setConfirmed] = useState(false),
    [error, setError] = useState(''),
    [recordId, setRecord] = useState('');
  const user = useSession().data?.user;
  const [classificationOpen, setClassificationOpen] = useState(false);
  const save = useMutation({
    mutationFn: () =>
      api(
        '/tax/profile',
        TaxProfileState,
        { expectedVersion: workspace.profile.version, profile: p },
        'PUT',
      ),
    onSuccess: onSaved,
  });
  const change = (
    key:
      | 'otherIncome'
      | 'eligibleDeductions'
      | 'paidTaxCredits'
      | 'shortLossBroughtForward'
      | 'longLossBroughtForward',
    value: string,
  ) => setP({ ...p, [key]: value });
  const record = workspace.inputs.find((r) => r.id === recordId),
    annotation = p.annotations.find((a) => a.transactionId === recordId);
  const annotate = (
    key: 'amountInr' | 'deductibleFeesInr' | 'reference' | 'splitKind',
    value: string,
  ) => {
    if (!record) return;
    const next = { ...(annotation ?? { transactionId: recordId, reference: '' }), [key]: value };
    if (!value && key !== 'reference') delete next[key];
    setP({
      ...p,
      annotations: [...p.annotations.filter((a) => a.transactionId !== recordId), next],
    });
  };
  return (
    <form
      className="portfolio-form tax-editor"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setError('');
        if (!confirmed) {
          setError('Confirm the resident-investor scope and complete income declaration.');
          return;
        }
        if (!TaxProfile.safeParse(p).success) {
          setError('Enter valid INR amounts, classifications and source references.');
          return;
        }
        save.mutate();
      }}
    >
      <div className="tax-section-heading">
        <h2>Tax profile</h2>
        <span className="type-caption text-secondary">
          Tax year 2026–27 · all owned portfolios · INR
        </span>
      </div>
      <h3>Personal details</h3>
      <div className="portfolio-form-grid">
        <label className="portfolio-select">
          Tax regime
          <select
            aria-label="Tax regime"
            value={p.regime}
            onChange={(e) => setP({ ...p, regime: e.target.value as TaxProfile['regime'] })}
          >
            <option value="new">New regime</option>
            <option value="old">Old regime</option>
          </select>
        </label>
        <label className="portfolio-select">
          Age at year end
          <select
            value={p.age}
            onChange={(e) => setP({ ...p, age: e.target.value as TaxProfile['age'] })}
          >
            <option value="under60">Under 60</option>
            <option value="60to79">60–79</option>
            <option value="80plus">80 or older</option>
          </select>
        </label>
      </div>
      <h3>Income and credits</h3>
      <div className="portfolio-form-grid">
        <FormField
          label="Other ordinary income · INR"
          inputMode="decimal"
          value={p.otherIncome}
          onChange={(e) => change('otherIncome', e.target.value)}
        />
        <FormField
          label="Eligible deductions · INR"
          inputMode="decimal"
          value={p.eligibleDeductions}
          onChange={(e) => change('eligibleDeductions', e.target.value)}
        />
        <FormField
          label="Verified TDS / advance tax credits · INR"
          inputMode="decimal"
          value={p.paidTaxCredits}
          onChange={(e) => change('paidTaxCredits', e.target.value)}
        />
      </div>
      <details>
        <summary>Income and deduction guidance</summary>
        <p className="type-caption text-secondary">
          Enter annual income before your eligible deductions, excluding Folio dividends and capital
          gains. Include salary standard deduction only once. Check deductions permitted under your
          selected regime. Credits must match your tax statement; ledger fees are not automatically
          TDS.
        </p>
      </details>
      <details>
        <summary>Outside Folio gains & carried losses</summary>
        <p className="type-caption text-secondary">
          Use signed gains/losses for capital assets. VDA is the sum of profitable transfers,
          without offsetting losses. Enter only valid brought-forward capital losses.
        </p>
        <div className="portfolio-form-grid">
          {(
            [
              ['st20', 'Equity short-term · INR'],
              ['stSlab', 'Slab-rate short-term · INR'],
              ['ltEligible', 'Eligible equity long-term · INR'],
              ['ltOther', 'Other long-term · INR'],
              ['vda', 'Taxable VDA profits · INR'],
            ] as const
          ).map(([key, label]) => (
            <FormField
              key={key}
              label={label}
              inputMode="decimal"
              value={p.outside[key]}
              onChange={(e) => setP({ ...p, outside: { ...p.outside, [key]: e.target.value } })}
            />
          ))}
          <FormField
            label="Brought-forward short-term loss · INR"
            value={p.shortLossBroughtForward}
            onChange={(e) => change('shortLossBroughtForward', e.target.value)}
            inputMode="decimal"
          />
          <FormField
            label="Brought-forward long-term loss · INR"
            value={p.longLossBroughtForward}
            onChange={(e) => change('longLossBroughtForward', e.target.value)}
            inputMode="decimal"
          />
        </div>
      </details>
      <details
        open={classificationOpen}
        onToggle={(e) => setClassificationOpen(e.currentTarget.open)}
      >
        <summary>
          Asset tax classifications · {workspace.instruments.length}{' '}
          {workspace.instruments.length === 1 ? 'asset' : 'assets'}
        </summary>
        <p className="type-caption text-secondary">
          Confirm against contract notes and fund documents. Equity-STT requires eligible assets and
          the applicable acquisition/transfer STT conditions. Gold/silver ETFs are not equity funds.
          Unknown stays unavailable.
        </p>
        {workspace.instruments.map((i) => {
          const c = p.classifications.find((c) => c.instrumentId === i.id);
          const update = (value: Partial<TaxProfile['classifications'][number]>) =>
            setP({
              ...p,
              classifications: [
                ...p.classifications.filter((c) => c.instrumentId !== i.id),
                {
                  instrumentId: i.id,
                  category: c?.category ?? 'unsupported',
                  reference: c?.reference ?? '',
                  ...c,
                  ...value,
                },
              ],
            });
          return (
            <fieldset key={i.id} className="tax-asset-input">
              <legend>
                {i.symbol} · {i.exchange} · {i.currency}
              </legend>
              <div className="portfolio-form-grid">
                <label className="portfolio-select">
                  Classification
                  <select
                    aria-label={'Tax classification · ' + i.id}
                    value={c?.category ?? ''}
                    onChange={(e) =>
                      update({ category: e.target.value as NonNullable<typeof c>['category'] })
                    }
                  >
                    <option value="" disabled>
                      Select tax treatment
                    </option>
                    {Object.entries(categories)
                      .filter(
                        ([key]) =>
                          key === 'unsupported' ||
                          (i.assetClass === 'crypto' && key === 'vda') ||
                          (i.exchange === 'US' && key === 'foreign') ||
                          (['NSE', 'BSE'].includes(i.exchange) &&
                            (key === 'equity-stt' ||
                              (i.assetClass === 'etf' &&
                                ['listed-other', 'debt-fund'].includes(key)))),
                      )
                      .map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                  </select>
                </label>
                <FormField
                  label={'Classification source · ' + i.id}
                  value={c?.reference ?? ''}
                  onChange={(e) => update({ reference: e.target.value })}
                />
              </div>
              {i.currency !== 'INR' && (
                <details>
                  <summary>Sell-today tax FX · sourced manual assumption</summary>
                  <p className="type-caption text-secondary">
                    Statutory tax conversion can differ from ECB accounting FX. Supply the
                    applicable tax rate/date/source. This assumption is not an automatically
                    verified tax-bank feed.
                  </p>
                  <div className="portfolio-form-grid">
                    {(['rate', 'date', 'reference'] as const).map((key) => (
                      <FormField
                        key={key}
                        label={
                          key === 'rate'
                            ? 'INR per ' + i.currency
                            : key === 'date'
                              ? 'Tax FX source date'
                              : 'Tax FX source reference'
                        }
                        type={key === 'date' ? 'date' : 'text'}
                        value={c?.saleFx?.[key] ?? ''}
                        onChange={(e) =>
                          update({
                            saleFx: {
                              rate: c?.saleFx?.rate ?? '',
                              date: c?.saleFx?.date ?? '',
                              reference: c?.saleFx?.reference ?? '',
                              [key]: e.target.value,
                            },
                          })
                        }
                      />
                    ))}
                  </div>
                </details>
              )}
            </fieldset>
          );
        })}
      </details>
      <details>
        <summary>Transaction tax costs & sources</summary>
        <p className="type-caption text-secondary">
          Add allowable tax acquisition cost for buys with fees or foreign currency. STT is not
          deductible. For sales, supply gross INR consideration and deductible expenses, excluding
          STT/TDS. VDA disposal fees are never deducted. For foreign dividends enter gross taxable
          INR income. These annotations do not change your ledger.
        </p>
        <label className="portfolio-select">
          Transaction
          <select
            aria-label="Transaction"
            value={recordId}
            onChange={(e) => setRecord(e.target.value)}
          >
            <option value="">Select an owned record</option>
            {workspace.inputs
              .filter((r) => !r.voided)
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.date} · {r.type} · {r.instrumentId} · {r.id.slice(-6)}
                </option>
              ))}
          </select>
        </label>
        {record && (
          <div className="portfolio-form-grid">
            {record.type === 'SPLIT' ? (
              <label className="portfolio-select">
                Corporate action
                <select
                  value={annotation?.splitKind ?? ''}
                  onChange={(e) => annotate('splitKind', e.target.value)}
                >
                  <option value="">Confirm treatment</option>
                  <option value="stock-split">Stock split · existing cost/date preserved</option>
                  <option value="bonus">Bonus · tax calculation unavailable</option>
                </select>
              </label>
            ) : (
              <>
                <FormField
                  label={
                    record.type === 'BUY'
                      ? 'Allowable acquisition cost · INR'
                      : record.type === 'DIVIDEND'
                        ? 'Gross taxable dividend · INR'
                        : 'Gross sale consideration · INR'
                  }
                  inputMode="decimal"
                  value={annotation?.amountInr ?? ''}
                  onChange={(e) => annotate('amountInr', e.target.value)}
                />
                {record.type === 'SELL' && (
                  <FormField
                    label="Deductible sale expenses · INR"
                    inputMode="decimal"
                    value={annotation?.deductibleFeesInr ?? ''}
                    onChange={(e) => annotate('deductibleFeesInr', e.target.value)}
                  />
                )}
              </>
            )}
            <FormField
              label="Tax amount / action source"
              value={annotation?.reference ?? ''}
              onChange={(e) => annotate('reference', e.target.value)}
            />
            <Button
              onClick={() =>
                setP({
                  ...p,
                  annotations: p.annotations.filter((a) => a.transactionId !== recordId),
                })
              }
            >
              Remove annotation
            </Button>
          </div>
        )}
      </details>
      <label className="auth-check">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
        />
        I am a resident Indian individual investing as capital assets. I have declared all relevant
        annual income, outside gains/losses, eligible deductions and credits; zero means none.
      </label>
      {(error || save.error) && (
        <p role="alert" className="text-negative type-compact">
          {error ||
            (save.error instanceof ApiError
              ? save.error.message
              : 'Tax settings could not be saved. Retry.')}
        </p>
      )}
      <div className="portfolio-actions">
        <Button kind="Primary" type="submit" disabled={save.isPending || user?.demoReadonly}>
          {save.isPending ? 'Saving…' : 'Save tax profile'}
        </Button>
        <span className="type-caption text-secondary">
          NRI, business trading, DTAA and tax-return filing are unsupported.
        </span>
      </div>
    </form>
  );
}
function Rules() {
  return (
    <div className="tax-rules">
      <h2>India · tax year 2026–27</h2>
      <table className="portfolio-table">
        <caption>Capital-investor rates · before surcharge and 4% cess</caption>
        <thead>
          <tr>
            <th>Asset</th>
            <th>Short-term</th>
            <th>Long-term</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Eligible equity / equity-oriented fund · STT conditions</th>
            <td>Up to 12 months · 20%</td>
            <td>Over 12 months · 12.5% above shared ₹1,25,000</td>
          </tr>
          <tr>
            <th scope="row">Indian listed non-debt ETF</th>
            <td>Up to 12 months · income slab</td>
            <td>Over 12 months · 12.5%</td>
          </tr>
          <tr>
            <th scope="row">Specified debt fund · acquired from 1 Apr 2023</th>
            <td>Income slab, regardless of holding period</td>
            <td>No long-term concession</td>
          </tr>
          <tr>
            <th scope="row">Foreign shares / ETF</th>
            <td>Up to 24 months · income slab</td>
            <td>Over 24 months · 12.5%; sourced tax INR amounts required</td>
          </tr>
          <tr>
            <th scope="row">Crypto / VDA</th>
            <td colSpan={2}>
              30% on profitable transfers, regardless of holding period. No VDA loss
              set-off/carry-forward; only acquisition cost deductible.
            </td>
          </tr>
        </tbody>
      </table>
      <div className="portfolio-form-grid">
        <section>
          <h3>New regime slabs</h3>
          <dl className="portfolio-details">
            {[
              ['Up to ₹4 lakh', '0%'],
              ['₹4–8 lakh', '5%'],
              ['₹8–12 lakh', '10%'],
              ['₹12–16 lakh', '15%'],
              ['₹16–20 lakh', '20%'],
              ['₹20–24 lakh', '25%'],
              ['Above ₹24 lakh', '30%'],
            ].map(([a, b]) => (
              <div key={a}>
                <dt>{a}</dt>
                <dd>{b}</dd>
              </div>
            ))}
          </dl>
          <p className="type-caption text-secondary">
            Resident rebate up to ₹60,000 at total income ≤₹12 lakh, capped to slab-rate tax.
            Marginal rebate above ₹12 lakh. Special-rate income is not rebated.
          </p>
        </section>
        <section>
          <h3>Old regime slabs</h3>
          <p className="type-compact">
            Basic exemption: ₹2.5 lakh (under 60), ₹3 lakh (60–79), ₹5 lakh (80+). Above exemption
            to ₹5 lakh: 5%; ₹5–10 lakh: 20%; above ₹10 lakh: 30%.
          </p>
          <p className="type-caption text-secondary">
            Resident rebate up to ₹12,500 at total income ≤₹5 lakh; eligible equity LTCG tax
            excluded. Income above ₹50 lakh needs surcharge/marginal-relief review; this estimator
            withholds the final amount.
          </p>
        </section>
      </div>
      <details>
        <summary>TDS, STT & charges</summary>
        <p className="type-compact">
          VDA: indicative 1% TDS on consideration, not profit. Threshold ₹50,000 when paid by a
          specified individual/HUF, otherwise ₹10,000, subject to the payer’s annual aggregate and
          conditions. Folio cannot infer the payer’s threshold or actual deduction. Enter verified
          credits from your tax statement; TDS is a credit, not extra tax.
        </p>
        <p className="type-compact">
          Delivery equity STT: 0.1% on buy and sell. Equity-oriented fund delivery: purchase nil,
          sale 0.001%. Brokerage, exchange fees, stamp duty and GST depend on the actual contract
          note. Folio does not invent or automatically add broker charges. STT is excluded from
          deductible capital-gains expenses.
        </p>
        <a
          className="auth-link"
          href="https://www.nseindia.com/static/invest/first-time-investor-sebi-turnover-fees-stt-other-levies"
          target="_blank"
          rel="noreferrer"
        >
          NSE · charges and levies
        </a>
      </details>
      <details>
        <summary>Method & limitations</summary>
        <p className="type-compact">
          All owned portfolios share the annual equity LTCG threshold once. Existing FIFO determines
          consumed/remaining units. Long losses offset other long-term then eligible long-term
          gains; short losses offset slab short-term, 20% short-term, other long-term, then eligible
          long-term gains. This is a disclosed lawful allocation, not optimal tax planning. No
          capital loss offsets ordinary income or VDA.
        </p>
        <p className="type-compact">
          Unused basic exemption offsets eligible capital gains once; not VDA. Hypothetical sales
          assume no deductible disposal expenses and the displayed quote/source, with a manual
          tax-FX assumption for foreign assets. Row rates are indicative; do not add them as
          individual tax bills. Pre-2018 equity grandfathering, bonus lots, agricultural
          integration, exemptions/reinvestment, foreign-tax credit and surcharge calculations are
          not supported. Figures are estimates before filing rounding, interest or penalties.
        </p>
      </details>
      <h3>Official sources · checked 27 Oct 2026</h3>
      <ul>
        {TAX_SOURCES.map((s) => (
          <li key={s.url}>
            <a className="auth-link" href={s.url} target="_blank" rel="noreferrer">
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TaxScreen() {
  const client = useQueryClient(),
    f = useFinancialDisplay(),
    [tab, setTab] = useState('Overview'),
    [saved, setSaved] = useState(false),
    heading = useRef<HTMLHeadingElement>(null);
  const query = useQuery({
    queryKey: ['domain', 'tax'],
    queryFn: ({ signal }) =>
      api('/tax?year=2026', TaxWorkspace, undefined, 'GET', true, {}, signal),
    retry: false,
    staleTime: 10000,
    refetchOnWindowFocus: true,
  });
  useEffect(() => {
    heading.current?.focus();
  }, [tab]);
  const w = query.data;
  function exportData() {
    if (!w) return;
    const blob = new Blob([JSON.stringify(w, null, 2)], { type: 'application/json' }),
      url = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = url;
    a.download = 'Folio-Tax-Estimate-2026-27.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="portfolio-screen tax-screen">
      <div className="portfolio-heading">
        <h1 ref={heading} tabIndex={-1}>
          Tax
        </h1>
        <div className="portfolio-actions">
          <span className="type-caption text-secondary">2026–27 · India · all portfolios</span>
          <Button disabled={query.isFetching} onClick={() => void query.refetch()}>
            {query.isFetching ? 'Updating…' : 'Refresh estimate'}
          </Button>
        </div>
      </div>
      <p className="type-caption text-secondary">Estimates for resident Indian investors · INR</p>
      {query.error && (
        <div role="alert">
          <p className="text-negative">
            {query.error instanceof ApiError
              ? query.error.message
              : 'Tax estimates could not be loaded.'}
          </p>
          <Button onClick={() => void query.refetch()}>Retry</Button>
        </div>
      )}
      {!w && query.isPending ? (
        <ContentState loading />
      ) : (
        w && (
          <>
            {tab === 'Overview' && w.realizedTotals && (
              <section className="portfolio-summary" aria-label="Tax summary">
                <Metric label="Estimated annual income tax" value={w.realizedTotals?.total} />
                <Metric label="Paid tax credits" value={w.realizedTotals?.credits} />
                <Metric label="Estimated balance / refund (−)" value={w.realizedTotals?.balance} />
                <Metric label="Extra tax if all sold today" value={w.incrementalSellTax} />
              </section>
            )}
            <nav className="tax-tabs" aria-label="Tax views">
              {[
                'Overview',
                'Realized gains',
                'If sold today',
                'Tax profile',
                'Rules & charges',
              ].map((t) => (
                <Button
                  key={t}
                  aria-pressed={tab === t}
                  onClick={() => {
                    setTab(t);
                    setSaved(false);
                  }}
                >
                  {t}
                </Button>
              ))}
            </nav>
            {saved && (
              <p role="status" className="type-compact text-positive">
                Tax profile saved.
              </p>
            )}
            {tab === 'Tax profile' ? (
              <section className="portfolio-panel">
                <ProfileEditor
                  key={w.profile.version}
                  workspace={w}
                  onSaved={() => {
                    setSaved(true);
                    void client.invalidateQueries({ queryKey: ['domain', 'tax'] });
                  }}
                />
              </section>
            ) : tab === 'Rules & charges' ? (
              <section className="portfolio-panel">
                <Rules />
              </section>
            ) : (
              <>
                {w.reasons.length > 0 && (
                  <section className="portfolio-panel tax-input-notice">
                    <div>
                      <strong>
                        {w.profile.profile ? 'Estimate needs input' : 'Set up your tax estimate'}
                      </strong>
                      <span className="type-caption text-secondary">
                        {w.reasons.length} item{w.reasons.length === 1 ? '' : 's'} to review
                      </span>
                    </div>
                    <Button onClick={() => setTab('Tax profile')}>Review tax inputs</Button>
                    <details>
                      <summary>What’s needed</summary>
                      <ul>
                        {w.reasons.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                    </details>
                  </section>
                )}
                {tab === 'Overview' ? (
                  <>
                    <div className="tax-overview-grid">
                      <section className="portfolio-panel">
                        <h2>Estimated annual income tax</h2>
                        {w.realizedTotals ? (
                          <dl className="portfolio-details">
                            {(
                              [
                                ['Ordinary taxable income', w.realizedTotals.ordinaryIncome],
                                ['Short-term equity gains', w.realizedTotals.st20],
                                ['Eligible long-term gains', w.realizedTotals.ltEligible],
                                ['Taxable VDA profits', w.realizedTotals.vda],
                                ['Slab tax', w.realizedTotals.slabTax],
                                ['Special-rate tax', w.realizedTotals.specialTax],
                                ['Rebate', w.realizedTotals.rebate],
                                ['Health & education cess · 4%', w.realizedTotals.cess],
                                ['Total tax · before credits', w.realizedTotals.total],
                              ] as const
                            ).map(([label, value]) => (
                              <div key={label}>
                                <dt>{label}</dt>
                                <dd className="type-numeric">{f.money(value)}</dd>
                              </div>
                            ))}
                          </dl>
                        ) : (
                          <p className="type-compact text-secondary">
                            Complete the relevant tax inputs to calculate a reliable total.
                          </p>
                        )}
                      </section>
                      <section className="portfolio-panel">
                        <h2>If all holdings sold today</h2>
                        <Metric
                          label="Additional estimated income tax"
                          value={w.incrementalSellTax}
                        />
                        <details>
                          <summary>How this estimate works</summary>
                          <p className="type-compact text-secondary">
                            Hypothetical sale of all remaining lots across {w.portfolioCount}{' '}
                            portfolio{w.portfolioCount === 1 ? '' : 's'}. Includes this year’s
                            realized activity and declared income. No sale is recorded.
                          </p>
                          <p className="type-caption text-secondary">
                            Current permitted quotes only; stale/missing inputs withhold the
                            combined estimate. Sale expenses assumed zero. Tax remains in INR
                            regardless of display currency.
                          </p>
                        </details>
                        <Button onClick={() => setTab('If sold today')}>View lots</Button>
                      </section>
                    </div>
                    <section className="portfolio-panel">
                      <div className="tax-section-heading">
                        <h2>Realized activity</h2>
                        <Button onClick={exportData}>Export JSON</Button>
                      </div>
                      <Gains rows={w.realized} kind="realized" />
                    </section>
                  </>
                ) : (
                  <section className="portfolio-panel">
                    <h2>{tab}</h2>
                    {tab === 'If sold today' && (
                      <p className="type-caption text-secondary">
                        Current quote × remaining units, using tax cost and disclosed assumptions.
                        Indicative rates before shared allowances, income slabs, rebate and cess.
                      </p>
                    )}
                    <Gains
                      key={tab}
                      rows={tab === 'Realized gains' ? w.realized : w.lots}
                      kind={tab === 'Realized gains' ? 'realized' : 'lots'}
                    />
                  </section>
                )}
              </>
            )}
            <p className="type-caption text-secondary">
              Updated {f.date(w.checkedAt)} · {w.rulesVersion}
            </p>
          </>
        )
      )}
    </div>
  );
}
