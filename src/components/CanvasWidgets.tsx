import { useState, useMemo } from 'react';
import {
  type CalculatorInput,
  type ChartData,
  type QuoteRow,
  formatZarCents,
  calculateLoanPayment,
  calculateAmortizationSchedule,
  calculateEffectiveApr,
  calculateEskomSavings5Year,
  calculateQuoteTotals,
} from '../schema';
import { IconCheck, IconClose, IconEdit, IconPlus, IconShieldCheck, IconTrash } from './Icons';

export function ExecutiveKPIStrip({
  calculatorInput,
  selected,
  onSelect,
}: {
  calculatorInput: CalculatorInput;
  selected: boolean;
  onSelect: () => void;
}) {
  const loanOutput = calculateLoanPayment(calculatorInput);
  const effectiveAprBps = calculateEffectiveApr(
    calculatorInput.principalCents,
    calculatorInput.rateBps,
    calculatorInput.termMonths
  );
  const eskomSavings = calculateEskomSavings5Year(loanOutput.monthlyPaymentCents);

  const cards = [
    {
      id: 'monthly',
      label: 'Monthly Installment',
      value: formatZarCents(loanOutput.monthlyPaymentCents),
      meta: 'ZAR / month',
      tone: 'accent',
    },
    {
      id: 'repayable',
      label: 'Total Repayable',
      value: formatZarCents(loanOutput.totalCostCents),
      meta: `${calculatorInput.termMonths} months`,
      tone: 'neutral',
    },
    {
      id: 'apr',
      label: 'Effective APR',
      value: `${(effectiveAprBps / 100).toFixed(2)}%`,
      meta: 'p.a. nominal',
      tone: 'success',
    },
    {
      id: 'savings',
      label: '5-Year Eskom Savings',
      value: formatZarCents(eskomSavings),
      meta: '+12% tariff esc.',
      tone: 'warning',
    },
  ] as const;

  return (
    <section
      className={`canvas-widget ${selected ? 'is-selected' : ''}`}
      onClick={onSelect}
      aria-labelledby="exec-kpi-heading"
    >
      <div className="widget-eyebrow">
        <span className="widget-tag">KPI-STRIP</span>
        <h2 id="exec-kpi-heading" className="widget-eyebrow-title">
          Executive Financial Telemetry
        </h2>
      </div>
      <div className="kpi-grid" role="list">
        {cards.map((card) => (
          <div key={card.id} className={`kpi-card tone-${card.tone}`} role="listitem">
            <span className="kpi-label">{card.label}</span>
            <span className="kpi-value tabular-nums">{card.value}</span>
            <span className="kpi-meta">{card.meta}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function LoanCalculatorWidget({
  calculatorInput,
  onCalculatorChange,
  selected,
  onSelect,
}: {
  calculatorInput: CalculatorInput;
  onCalculatorChange: (input: CalculatorInput) => void;
  selected: boolean;
  onSelect: () => void;
}) {
  const [showAmortization, setShowAmortization] = useState(false);
  const [page, setPage] = useState(0);
  const ITEMS_PER_PAGE = 6;

  const loanOutput = useMemo(() => calculateLoanPayment(calculatorInput), [calculatorInput]);
  const schedule = useMemo(() => calculateAmortizationSchedule(calculatorInput), [calculatorInput]);

  const totalCost = Math.max(1, calculatorInput.principalCents + loanOutput.totalInterestCents);
  const principalPct = Math.round((calculatorInput.principalCents / totalCost) * 100);
  const interestPct = Math.max(0, 100 - principalPct);

  const totalPages = Math.max(1, Math.ceil(schedule.rows.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleRows = schedule.rows.slice(
    safePage * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE + ITEMS_PER_PAGE
  );

  const updateField = (field: keyof CalculatorInput, raw: number) => {
    onCalculatorChange({ ...calculatorInput, [field]: raw });
  };

  return (
    <section
      className={`canvas-widget studio-card ${selected ? 'is-selected' : ''}`}
      onClick={onSelect}
      aria-labelledby="calc-heading"
    >
      <div className="studio-card-header">
        <div>
          <span className="widget-tag">CALCULATOR · INV-ZAR-CENTS</span>
          <h3 id="calc-heading" className="studio-card-title">
            Solar & SME Financing Calculator
          </h3>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={(e) => {
            e.stopPropagation();
            setShowAmortization((v) => !v);
          }}
          aria-expanded={showAmortization}
          aria-controls="amortization-table"
        >
          {showAmortization ? 'Hide Schedule' : 'Amortization Schedule'}
        </button>
      </div>

      <div className="studio-card-body">
        <div className="slider-grid">
          <div className="slider-field">
            <div className="slider-head">
              <label htmlFor="principal-slider" className="field-label">
                Principal Amount
              </label>
              <span className="field-readout tabular-nums">
                {formatZarCents(calculatorInput.principalCents)}
              </span>
            </div>
            <input
              id="principal-slider"
              type="range"
              className="studio-range"
              min={2500000}
              max={50000000}
              step={500000}
              value={calculatorInput.principalCents}
              onChange={(e) => updateField('principalCents', parseInt(e.target.value, 10))}
            />
          </div>

          <div className="slider-field">
            <div className="slider-head">
              <label htmlFor="rate-slider" className="field-label">
                Interest Rate (p.a.)
              </label>
              <span className="field-readout tabular-nums">
                {(calculatorInput.rateBps / 100).toFixed(2)}%
              </span>
            </div>
            <input
              id="rate-slider"
              type="range"
              className="studio-range"
              min={950}
              max={1650}
              step={25}
              value={calculatorInput.rateBps}
              onChange={(e) => updateField('rateBps', parseInt(e.target.value, 10))}
            />
          </div>

          <div className="slider-field">
            <div className="slider-head">
              <label htmlFor="term-slider" className="field-label">
                Repayment Term
              </label>
              <span className="field-readout tabular-nums">
                {calculatorInput.termMonths} months
              </span>
            </div>
            <input
              id="term-slider"
              type="range"
              className="studio-range"
              min={12}
              max={60}
              step={6}
              value={calculatorInput.termMonths}
              onChange={(e) => updateField('termMonths', parseInt(e.target.value, 10))}
            />
          </div>
        </div>

        <div className="allocation-bar-block" role="img" aria-label={`Principal ${principalPct}%, Interest ${interestPct}%`}>
          <div className="allocation-legend">
            <span className="legend-item">
              <span className="legend-dot dot-accent" />
              Principal: <strong className="tabular-nums">{formatZarCents(calculatorInput.principalCents)}</strong> ({principalPct}%)
            </span>
            <span className="legend-item">
              <span className="legend-dot dot-warning" />
              Interest: <strong className="tabular-nums">{formatZarCents(loanOutput.totalInterestCents)}</strong> ({interestPct}%)
            </span>
          </div>
          <div className="allocation-track">
            <div className="allocation-fill-principal" style={{ width: `${principalPct}%` }} />
            <div className="allocation-fill-interest" style={{ width: `${interestPct}%` }} />
          </div>
        </div>

        {showAmortization && (
          <div id="amortization-table" className="table-wrap" role="region" aria-label="Amortization schedule">
            <table className="studio-table">
              <thead>
                <tr>
                  <th scope="col">Mo</th>
                  <th scope="col" className="num">Opening</th>
                  <th scope="col" className="num">Principal</th>
                  <th scope="col" className="num">Interest</th>
                  <th scope="col" className="num">Closing</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => (
                  <tr key={row.month}>
                    <td className="tabular-nums">{row.month}</td>
                    <td className="num tabular-nums">{formatZarCents(row.openingBalanceCents)}</td>
                    <td className="num tabular-nums">{formatZarCents(row.principalCents)}</td>
                    <td className="num tabular-nums">{formatZarCents(row.interestCents)}</td>
                    <td className="num tabular-nums">{formatZarCents(row.closingBalanceCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="table-pager">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={safePage === 0}
                onClick={(e) => {
                  e.stopPropagation();
                  setPage((p) => Math.max(0, p - 1));
                }}
              >
                Previous
              </button>
              <span className="pager-label tabular-nums">
                Page {safePage + 1} / {totalPages}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={safePage >= totalPages - 1}
                onClick={(e) => {
                  e.stopPropagation();
                  setPage((p) => Math.min(totalPages - 1, p + 1));
                }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function QuoteGeneratorWidget({
  quoteRows,
  onQuoteRowsChange,
  selected,
  onSelect,
}: {
  quoteRows: QuoteRow[];
  onQuoteRowsChange: (rows: QuoteRow[]) => void;
  selected: boolean;
  onSelect: () => void;
}) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState<{ item: string; qty: number; randPrice: string }>({
    item: '',
    qty: 1,
    randPrice: '0',
  });

  const totals = useMemo(() => calculateQuoteTotals(quoteRows), [quoteRows]);

  const addItem = () => {
    const newRow: QuoteRow = {
      item: 'Enterprise Advisory Module',
      qty: 1,
      unitPriceCents: 1250000,
      totalCents: 1250000,
    };
    const next = [...quoteRows, newRow];
    onQuoteRowsChange(next);
    setEditingIndex(next.length - 1);
    setDraft({ item: newRow.item, qty: newRow.qty, randPrice: (newRow.unitPriceCents / 100).toFixed(2) });
  };

  const startEdit = (idx: number, row: QuoteRow) => {
    setEditingIndex(idx);
    setDraft({ item: row.item, qty: row.qty, randPrice: (row.unitPriceCents / 100).toFixed(2) });
  };

  const saveEdit = (idx: number) => {
    const unitPriceCents = Math.max(0, Math.round((parseFloat(draft.randPrice) || 0) * 100));
    const qty = Math.max(1, draft.qty || 1);
    const updated: QuoteRow = {
      item: draft.item.trim() || 'Untitled Item',
      qty,
      unitPriceCents,
      totalCents: qty * unitPriceCents,
    };
    onQuoteRowsChange(quoteRows.map((r, i) => (i === idx ? updated : r)));
    setEditingIndex(null);
  };

  const deleteRow = (idx: number) => {
    onQuoteRowsChange(quoteRows.filter((_, i) => i !== idx));
    if (editingIndex === idx) setEditingIndex(null);
  };

  return (
    <section
      className={`canvas-widget studio-card ${selected ? 'is-selected' : ''}`}
      onClick={onSelect}
      aria-labelledby="quote-heading"
    >
      <div className="studio-card-header">
        <div>
          <span className="widget-tag">QUOTE-TABLE · 15% ZA VAT</span>
          <h3 id="quote-heading" className="studio-card-title">
            Commercial Quote Schedule
          </h3>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={(e) => {
            e.stopPropagation();
            addItem();
          }}
        >
          <IconPlus /> Add Line Item
        </button>
      </div>

      <div className="studio-card-body">
        <div className="table-wrap">
          <table className="studio-table">
            <thead>
              <tr>
                <th scope="col">Line Item</th>
                <th scope="col" className="num">Qty</th>
                <th scope="col" className="num">Unit (ZAR)</th>
                <th scope="col" className="num">Subtotal</th>
                <th scope="col" className="num">Actions</th>
              </tr>
            </thead>
            <tbody>
              {quoteRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty-table-cell">
                    No line items configured. Click "Add Line Item" to begin.
                  </td>
                </tr>
              ) : (
                quoteRows.map((row, idx) =>
                  editingIndex === idx ? (
                    <tr key={`${row.item}-${idx}`}>
                      <td>
                        <input
                          type="text"
                          className="studio-input input-compact"
                          value={draft.item}
                          onChange={(e) => setDraft({ ...draft, item: e.target.value })}
                          aria-label="Line item name"
                        />
                      </td>
                      <td className="num">
                        <input
                          type="number"
                          min={1}
                          className="studio-input input-compact input-qty"
                          value={draft.qty}
                          onChange={(e) => setDraft({ ...draft, qty: parseInt(e.target.value, 10) || 1 })}
                          aria-label="Quantity"
                        />
                      </td>
                      <td className="num">
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          className="studio-input input-compact input-price"
                          value={draft.randPrice}
                          onChange={(e) => setDraft({ ...draft, randPrice: e.target.value })}
                          aria-label="Unit price in ZAR"
                        />
                      </td>
                      <td className="num tabular-nums">
                        {formatZarCents(Math.round((parseFloat(draft.randPrice) || 0) * 100) * Math.max(1, draft.qty))}
                      </td>
                      <td className="num">
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              saveEdit(idx);
                            }}
                            aria-label="Save line item"
                          >
                            <IconCheck />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingIndex(null);
                            }}
                            aria-label="Cancel edit"
                          >
                            <IconClose />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <tr key={`${row.item}-${idx}`}>
                      <td>{row.item}</td>
                      <td className="num tabular-nums">{row.qty}</td>
                      <td className="num tabular-nums">{formatZarCents(row.unitPriceCents)}</td>
                      <td className="num tabular-nums font-medium">{formatZarCents(row.totalCents)}</td>
                      <td className="num">
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              startEdit(idx, row);
                            }}
                            aria-label={`Edit ${row.item}`}
                          >
                            <IconEdit />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-danger"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteRow(idx);
                            }}
                            aria-label={`Delete ${row.item}`}
                          >
                            <IconTrash />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                )
              )}
            </tbody>
          </table>
        </div>

        <div className="quote-summary-bar">
          <div className="quote-summary-item">
            <span className="summary-label">Subtotal (Excl. VAT)</span>
            <span className="summary-val tabular-nums">{formatZarCents(totals.subtotalCents)}</span>
          </div>
          <div className="quote-summary-item">
            <span className="summary-label">VAT (15.0%)</span>
            <span className="summary-val tabular-nums">{formatZarCents(totals.taxCents)}</span>
          </div>
          <div className="quote-summary-item summary-total">
            <span className="summary-label">Total Payable (ZAR)</span>
            <span className="summary-val tabular-nums">{formatZarCents(totals.totalCents)}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function RevenueChartWidget({
  data,
  onChartTypeChange,
  selected,
  onSelect,
}: {
  data: ChartData;
  onChartTypeChange: (type: 'bar' | 'line') => void;
  selected: boolean;
  onSelect: () => void;
}) {
  const maxValue = Math.max(...data.dataPoints.map((d) => d.value), 1);
  const width = 760;
  const height = 240;
  const padX = 68;
  const padY = 24;
  const chartW = width - padX - 18;
  const chartH = height - padY * 2 - 20;
  const stepX = chartW / Math.max(1, data.dataPoints.length);
  const barW = stepX * 0.56;

  const getY = (val: number) => padY + chartH - (val / maxValue) * chartH;
  const getX = (i: number) => padX + i * stepX + stepX / 2;

  return (
    <section
      className={`canvas-widget studio-card ${selected ? 'is-selected' : ''}`}
      onClick={onSelect}
      aria-labelledby="chart-heading"
    >
      <div className="studio-card-header">
        <div>
          <span className="widget-tag">CHART · SVG TELEMETRY</span>
          <h3 id="chart-heading" className="studio-card-title">
            {data.title || 'Projected Revenue Trend (ZAR)'}
          </h3>
        </div>
        <div className="segmented-control" role="group" aria-label="Chart series type">
          <button
            type="button"
            className={`seg-btn ${data.type === 'bar' ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onChartTypeChange('bar');
            }}
            aria-pressed={data.type === 'bar'}
          >
            Bar
          </button>
          <button
            type="button"
            className={`seg-btn ${data.type === 'line' ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onChartTypeChange('line');
            }}
            aria-pressed={data.type === 'line'}
          >
            Line
          </button>
        </div>
      </div>

      <div className="studio-card-body">
        <svg className="chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Monthly revenue chart">
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padY + chartH * (1 - ratio);
            return (
              <g key={ratio}>
                <line x1={padX} y1={y} x2={width - 18} y2={y} stroke="var(--border-subtle)" strokeWidth="1" />
                <text
                  x={padX - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="var(--text-muted)"
                  className="tabular-nums"
                >
                  R{Math.round((maxValue * ratio) / 100000)}k
                </text>
              </g>
            );
          })}

          {data.type === 'bar' &&
            data.dataPoints.map((pt, i) => {
              const h = (pt.value / maxValue) * chartH;
              return (
                <rect
                  key={pt.label}
                  x={getX(i) - barW / 2}
                  y={getY(pt.value)}
                  width={barW}
                  height={h}
                  rx={3}
                  fill="var(--accent-primary)"
                  fillOpacity={0.85}
                />
              );
            })}

          {data.type === 'line' && (
            <g>
              <path
                fill="none"
                stroke="var(--accent-primary)"
                strokeWidth="2.25"
                d={`M${data.dataPoints.map((pt, i) => `${getX(i)},${getY(pt.value)}`).join(' L')}`}
              />
              {data.dataPoints.map((pt, i) => (
                <circle key={pt.label} cx={getX(i)} cy={getY(pt.value)} r={3.5} fill="var(--accent-primary)" />
              ))}
            </g>
          )}

          {data.dataPoints.map((pt, i) => (
            <text
              key={pt.label}
              x={getX(i)}
              y={height - 10}
              textAnchor="middle"
              fontSize="10.5"
              fill="var(--text-muted)"
            >
              {pt.label}
            </text>
          ))}
        </svg>
      </div>
    </section>
  );
}

export function POPIAConsentWidget({
  selected,
  onSelect,
  onDownloadReceipt,
}: {
  selected: boolean;
  onSelect: () => void;
  onDownloadReceipt: () => void;
}) {
  const [consentGranted, setConsentGranted] = useState(true);

  return (
    <section
      className={`canvas-widget studio-card ${selected ? 'is-selected' : ''}`}
      onClick={onSelect}
      aria-labelledby="popia-heading"
    >
      <div className="studio-card-header">
        <div className="popia-title-row">
          <IconShieldCheck size={16} />
          <div>
            <span className="widget-tag">POPIA SECTION 19 · ZA</span>
            <h3 id="popia-heading" className="studio-card-title">
              Data Protection & Consent Governance
            </h3>
          </div>
        </div>
        <span className={`status-badge ${consentGranted ? 'badge-success' : 'badge-warning'}`}>
          {consentGranted ? 'Consent Active' : 'Restricted'}
        </span>
      </div>

      <div className="studio-card-body">
        <dl className="meta-grid">
          <div>
            <dt>Processing Purpose</dt>
            <dd>Commercial affordability assessment and ZAR quote issuance</dd>
          </div>
          <div>
            <dt>Retention Policy</dt>
            <dd>7 years (National Credit Act & POPIA Sec. 14)</dd>
          </div>
          <div>
            <dt>Encryption Standard</dt>
            <dd>Multi-key Fernet envelope + SHA-256 blind index</dd>
          </div>
        </dl>
        <div className="popia-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              onDownloadReceipt();
            }}
          >
            Download JSON Receipt
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              setConsentGranted((v) => !v);
            }}
          >
            {consentGranted ? 'Revoke Optional Sharing' : 'Restore Consent'}
          </button>
        </div>
      </div>
    </section>
  );
}
