import { FolioMark, OverviewIcon } from '../domain/OverviewIcon';

export function ProductPreview() {
  return (
    <figure className="landing-product" id="platform" data-product-stage>
      <div className="landing-product-frame" aria-hidden="true">
        <aside className="preview-sidebar">
          <div className="preview-brand">
            <FolioMark />
            Folio
          </div>
          <div className="preview-nav">
            <span className="active">
              <OverviewIcon path="/dashboard" />
              Portfolio
            </span>
            <span>
              <OverviewIcon path="/holdings" />
              Holdings
            </span>
            <span>
              <OverviewIcon path="/transactions" />
              Transactions
            </span>
            <span>
              <OverviewIcon path="/markets" />
              Markets
            </span>
          </div>
          <div className="preview-settings">
            <OverviewIcon path="/settings" />
            Settings
          </div>
        </aside>
        <div className="preview-workspace">
          <div className="preview-heading">
            <span>Portfolio overview</span>
            <span className="preview-date">Portfolio workspace</span>
          </div>
          <div className="preview-metrics">
            {['Holdings value', 'Remaining cost', 'Unrealized P&L', 'Unrealized return'].map(
              (label) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>—</strong>
                </div>
              ),
            )}
          </div>
          <div className="preview-panels">
            <div className="preview-chart">
              <div className="preview-panel-heading">
                <span>Portfolio value</span>
                <span className="preview-ranges">
                  1D　1W　1M　<span>All</span>
                </span>
              </div>
              <svg viewBox="0 0 600 195">
                <defs>
                  <linearGradient id="landing-chart-fill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="currentColor" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[30, 70, 110, 150, 190].map((y) => (
                  <line key={y} x1="0" x2="600" y1={y} y2={y} className="preview-gridline" />
                ))}
                <path
                  d="M0 169 24 164 43 170 67 153 92 157 115 142 139 146 164 129 184 137 211 115 235 120 257 101 281 112 307 83 329 91 350 74 371 83 391 55 410 62 433 45 453 51 473 31 493 42 518 19 537 28 562 10 582 18 600 4V195H0Z"
                  fill="url(#landing-chart-fill)"
                />
                <path
                  className="preview-trace"
                  d="M0 169 24 164 43 170 67 153 92 157 115 142 139 146 164 129 184 137 211 115 235 120 257 101 281 112 307 83 329 91 350 74 371 83 391 55 410 62 433 45 453 51 473 31 493 42 518 19 537 28 562 10 582 18 600 4"
                  pathLength="1"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <div className="preview-chart-foot">
                <span>Portfolio view</span>
                <span>Illustration</span>
              </div>
            </div>
            <div className="preview-allocation">
              <div className="preview-panel-heading">Allocation</div>
              <div className="preview-allocation-body">
                <svg viewBox="0 0 150 150">
                  <circle
                    cx="75"
                    cy="75"
                    r="55"
                    fill="none"
                    stroke="var(--text-secondary)"
                    strokeWidth="22"
                  />
                  <circle
                    cx="75"
                    cy="75"
                    r="55"
                    fill="none"
                    stroke="var(--accent-primary)"
                    strokeWidth="22"
                    pathLength="100"
                    strokeDasharray="57 100"
                    transform="rotate(-90 75 75)"
                  />
                  <circle
                    cx="75"
                    cy="75"
                    r="55"
                    fill="none"
                    stroke="var(--text-primary)"
                    strokeWidth="22"
                    pathLength="100"
                    strokeDasharray="17 100"
                    strokeDashoffset="-57"
                    transform="rotate(-90 75 75)"
                  />
                </svg>
                <div className="preview-legend">
                  <span>
                    Stocks <i>—</i>
                  </span>
                  <span>
                    ETFs <i>—</i>
                  </span>
                  <span>
                    Crypto <i>—</i>
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="preview-holdings">
            <div className="preview-panel-heading">Holdings</div>
            <div className="preview-table-head">
              <span>Asset</span>
              <span>Units</span>
              <span>Current value</span>
              <span>Allocation</span>
            </div>
            {[
              ['TC', 'TCS', 'Tata Consultancy Services'],
              ['SI', 'SILVERBEES', 'Nippon India Silver ETF'],
              ['₿', 'Bitcoin', 'Crypto'],
            ].map(([symbol, name, detail]) => (
              <div className="preview-row" key={name}>
                <div className="preview-asset">
                  <span className="preview-symbol">{symbol}</span>
                  <div>
                    <strong>{name}</strong>
                    <small>{detail}</small>
                  </div>
                </div>
                <span>—</span>
                <span>—</span>
                <span>—</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <figcaption>
        Illustrative product preview <span>·</span> Your account shows your actual data.
      </figcaption>
    </figure>
  );
}
