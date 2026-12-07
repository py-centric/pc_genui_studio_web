import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  type M3EConfig,
  type M3ESpec,
  type M3EComponent,
  type ComponentState,
  type QuoteTableData,
  type CalculatorInput,
  type CalculatorOutput,
  type ChartData,
  type KPICardData,
  type QuoteRow,
  ThemeMode,
  formatZarCents,
  calculateQuoteTotals,
  calculateLoanPayment,
  calculateAmortizationSchedule,
  calculateEffectiveApr,
  calculateEskomSavings5Year,
  validateSchema,
  generateWPShortcode,
  type PresetId,
  type PresetConfig,
  type ExecutiveKPIData,
  type AmortizationSchedule,
  type SchemaValidationResult,
  type WPShortcodeData,
  type POPIAConsentSummary,
  PRESETS,
  DEFAULT_PRESET,
} from './schema';

const DEFAULT_SPEC: M3ESpec = {
  version: 1,
  tokens: {
    colors: {
      '--color-primary': '#1e3a5f',
      '--color-secondary': '#006d77',
      '--color-accent': '#e8a838',
      '--color-success': '#2d8a3e',
      '--color-warning': '#c47600',
      '--color-error': '#c0392b',
    },
    spacing: {
      '--spacing-xs': '4px',
      '--spacing-sm': '8px',
      '--spacing-md': '16px',
      '--spacing-lg': '24px',
      '--spacing-xl': '32px',
    },
    radius: {
      '--radius-sm': '4px',
      '--radius-md': '8px',
      '--radius-lg': '12px',
      '--radius-full': '9999px',
    },
    font: {
      '--font-sans': 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      '--font-mono': '"SF Mono", "Fira Code", monospace',
    },
  },
  components: [
    {
      id: 'kpi-revenue',
      type: 'kpi-card',
      layout: 'card',
      title: 'Monthly Revenue',
      schema: {
        type: 'object',
        properties: {
          currentMonth: { type: 'number', minimum: 0 },
          previousMonth: { type: 'number', minimum: 0 },
          target: { type: 'number', minimum: 0 },
        },
        required: ['currentMonth', 'previousMonth', 'target'],
      },
    },
    {
      id: 'kpi-customers',
      type: 'kpi-card',
      layout: 'card',
      title: 'Active Customers',
      schema: {
        type: 'object',
        properties: {
          current: { type: 'number', minimum: 0 },
          previous: { type: 'number', minimum: 0 },
          growth: { type: 'number' },
        },
        required: ['current', 'previous', 'growth'],
      },
    },
    {
      id: 'kpi-conversion',
      type: 'kpi-card',
      layout: 'card',
      title: 'Conversion Rate',
      schema: {
        type: 'object',
        properties: {
          rate: { type: 'number', minimum: 0, maximum: 100 },
          change: { type: 'number' },
        },
        required: ['rate', 'change'],
      },
    },
    {
      id: 'kpi-churn',
      type: 'kpi-card',
      layout: 'card',
      title: 'Churn Rate',
      schema: {
        type: 'object',
        properties: {
          rate: { type: 'number', minimum: 0, maximum: 100 },
          change: { type: 'number' },
        },
        required: ['rate', 'change'],
      },
    },
    {
      id: 'loan-calculator',
      type: 'calculator',
      layout: 'full',
      title: 'Loan Calculator',
      description: 'Calculate monthly payments for business loans',
      schema: {
        type: 'object',
        properties: {
          principalCents: { type: 'number', minimum: 10000, maximum: 1000000000 },
          rateBps: { type: 'number', minimum: 0, maximum: 3000 },
          termMonths: { type: 'number', minimum: 1, maximum: 360 },
        },
        required: ['principalCents', 'rateBps', 'termMonths'],
      },
    },
    {
      id: 'quote-table',
      type: 'quote-table',
      layout: 'full',
      title: 'Quote Generator',
      description: 'Generate professional quotes with ZAR pricing',
      schema: {
        type: 'object',
        properties: {
          rows: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                item: { type: 'string', minLength: 1 },
                qty: { type: 'number', minimum: 1 },
                unitPriceCents: { type: 'number', minimum: 0 },
              },
              required: ['item', 'qty', 'unitPriceCents'],
            },
          },
        },
        required: ['rows'],
      },
    },
    {
      id: 'revenue-chart',
      type: 'chart',
      layout: 'full',
      title: 'Revenue Trend',
      description: 'Monthly revenue over the last 12 months',
      schema: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: ['bar', 'line'] },
          dataPoints: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                value: { type: 'number', minimum: 0 },
                color: { type: 'string' },
              },
              required: ['label', 'value'],
            },
          },
        },
        required: ['type', 'dataPoints'],
      },
    },
  ],
};

const INITIAL_QUOTE_ROWS: QuoteRow[] = [
  { item: 'Web Development', qty: 1, unitPriceCents: 15000000, totalCents: 15000000 },
  { item: 'UI/UX Design', qty: 1, unitPriceCents: 8000000, totalCents: 8000000 },
  { item: 'API Integration', qty: 2, unitPriceCents: 5000000, totalCents: 10000000 },
  { item: 'Testing & QA', qty: 1, unitPriceCents: 3000000, totalCents: 3000000 },
];

const INITIAL_CHART_DATA: ChartData = {
  type: 'bar',
  dataPoints: [
    { label: 'Jan', value: 12000000, color: '#1e3a5f' },
    { label: 'Feb', value: 15000000, color: '#1e3a5f' },
    { label: 'Mar', value: 13500000, color: '#1e3a5f' },
    { label: 'Apr', value: 18000000, color: '#006d77' },
    { label: 'May', value: 21000000, color: '#006d77' },
    { label: 'Jun', value: 19500000, color: '#006d77' },
    { label: 'Jul', value: 24000000, color: '#e8a838' },
    { label: 'Aug', value: 26000000, color: '#e8a838' },
    { label: 'Sep', value: 23000000, color: '#e8a838' },
    { label: 'Oct', value: 28000000, color: '#2d8a3e' },
    { label: 'Nov', value: 31000000, color: '#2d8a3e' },
    { label: 'Dec', value: 35000000, color: '#2d8a3e' },
  ],
  title: 'Monthly Revenue (ZAR)',
  xAxisLabel: 'Month',
  yAxisLabel: 'Revenue (ZAR)',
};

const INITIAL_KPI_DATA: Record<string, KPICardData> = {
  'kpi-revenue': {
    label: 'Monthly Revenue',
    value: formatZarCents(35000000),
    trend: 'up',
    trendValue: '+12.5%',
  },
  'kpi-customers': {
    label: 'Active Customers',
    value: '1,247',
    trend: 'up',
    trendValue: '+8.2%',
  },
  'kpi-conversion': {
    label: 'Conversion Rate',
    value: '3.24%',
    trend: 'up',
    trendValue: '+0.3%',
  },
  'kpi-churn': {
    label: 'Churn Rate',
    value: '2.1%',
    trend: 'down',
    trendValue: '-0.4%',
  },
};

function ThemeProvider({ children, config }: { children: React.ReactNode; config: M3EConfig }) {
  useEffect(() => {
    const root = document.documentElement;
    const theme = config.theme === 'auto'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : config.theme;

    root.setAttribute('data-theme', theme);
    root.setAttribute('data-calm', config.calmMode ? 'true' : 'false');

    if (config.theme === 'auto') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = (e: MediaQueryListEvent) => {
        root.setAttribute('data-theme', e.matches ? 'dark' : 'light');
      };
      mediaQuery.addEventListener('change', handler);
      return () => mediaQuery.removeEventListener('change', handler);
    }
  }, [config.theme, config.calmMode]);

  return <>{children}</>;
}

function KPICard({ data }: { data: KPICardData }) {
  return (
    <div className="kpi-card animate-fade-in">
      <div className="kpi-label">{data.label}</div>
      <div className="kpi-value font-mono">{data.value}</div>
      {data.trend && (
        <div className={`kpi-trend ${data.trend}`}>
          {data.trend === 'up' && '▲'}
          {data.trend === 'down' && '▼'}
          {data.trend === 'neutral' && '●'}
          {data.trendValue && <span>{data.trendValue}</span>}
        </div>
      )}
    </div>
  );
}

function KPISection({ spec, kpiData }: { spec: M3ESpec; kpiData: Record<string, KPICardData> }) {
  const kpiComponents = spec.components.filter((c) => c.type === 'kpi-card');

  if (kpiComponents.length === 0) return null;

  return (
    <section className="mt-lg animate-slide-up" aria-labelledby="kpi-heading">
      <h2 id="kpi-heading" className="text-2xl font-semibold mb-md">Key Metrics</h2>
      <div className="kpi-grid" role="list">
        {kpiComponents.map((comp) => (
          <div key={comp.id} role="listitem">
            <KPICard data={kpiData[comp.id] || { label: comp.title || comp.id, value: 'N/A' }} />
          </div>
        ))}
      </div>
    </section>
  );
}

function ExecutiveKPIStrip({ calculatorInput, quoteData }: { calculatorInput: CalculatorInput; quoteData: QuoteTableData }) {
  const loanOutput = calculateLoanPayment(calculatorInput);
  const effectiveAprBps = calculateEffectiveApr(calculatorInput.principalCents, calculatorInput.rateBps, calculatorInput.termMonths);
  const eskomSavings = calculateEskomSavings5Year(loanOutput.monthlyPaymentCents);

  const kpiData: ExecutiveKPIData = {
    monthlyInstallment: {
      label: 'Monthly Installment',
      value: formatZarCents(loanOutput.monthlyPaymentCents),
      trend: 'neutral',
      unit: 'ZAR/month',
    },
    totalRepayable: {
      label: 'Total Repayable',
      value: formatZarCents(loanOutput.totalCostCents),
      trend: 'neutral',
      unit: 'ZAR',
    },
    effectiveApr: {
      label: 'Effective APR',
      value: `${(effectiveAprBps / 100).toFixed(2)}%`,
      trend: 'neutral',
      unit: 'p.a.',
    },
    eskomSavings5Year: {
      label: '5-Year Eskom Savings',
      value: formatZarCents(eskomSavings),
      trend: 'up',
      trendValue: 'Projected',
      unit: 'ZAR',
    },
  };

  const kpiCards = [
    { key: 'monthlyInstallment', className: 'primary', icon: '💳' },
    { key: 'totalRepayable', className: 'warning', icon: '💰' },
    { key: 'effectiveApr', className: 'success', icon: '📊' },
    { key: 'eskomSavings5Year', className: 'accent', icon: '⚡' },
  ] as const;

  return (
    <section className="executive-kpi-strip animate-fade-in" aria-labelledby="exec-kpi-heading">
      <h2 id="exec-kpi-heading" className="sr-only">Executive KPIs</h2>
      <div className="executive-kpi-grid" role="list">
        {kpiCards.map(({ key, className, icon }) => {
          const data = kpiData[key];
          return (
            <div key={key} className={`executive-kpi-card ${className}`} role="listitem">
              <div className="executive-kpi-icon" aria-hidden="true">{icon}</div>
              <div className="executive-kpi-label">{data.label}</div>
              <div className="executive-kpi-value font-mono">{data.value}</div>
              {data.trend && (
                <div className="executive-kpi-sub">
                  {data.trend === 'up' && '▲ '}
                  {data.trend === 'down' && '▼ '}
                  {data.trendValue && <span>{data.trendValue}</span>}
                  {data.unit && <span> / {data.unit}</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function CalculatorSection({ 
  calculatorInput, 
  onCalculatorChange,
  quoteData,
}: { 
  calculatorInput: CalculatorInput; 
  onCalculatorChange: (input: CalculatorInput) => void;
  quoteData: QuoteTableData;
}) {
  const [localInput, setLocalInput] = useState<CalculatorInput>(calculatorInput);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showAmortization, setShowAmortization] = useState(false);
  const [amortizationPage, setAmortizationPage] = useState(0);
  const ITEMS_PER_PAGE = 12;

  const loanOutput = calculateLoanPayment(localInput);
  const amortizationSchedule = calculateAmortizationSchedule(localInput);
  const principalVsInterestRatio = localInput.principalCents > 0 
    ? loanOutput.totalInterestCents / localInput.principalCents 
    : 0;

  const validate = useCallback((input: CalculatorInput) => {
    const newErrors: Record<string, string> = {};
    if (input.principalCents < 2500000) newErrors.principalCents = 'Minimum principal is R25,000.00';
    if (input.principalCents > 50000000) newErrors.principalCents = 'Maximum principal is R500,000.00';
    if (input.rateBps < 950) newErrors.rateBps = 'Minimum rate is 9.50%';
    if (input.rateBps > 1650) newErrors.rateBps = 'Maximum rate is 16.50%';
    if (input.termMonths < 12) newErrors.termMonths = 'Minimum term is 12 months';
    if (input.termMonths > 60) newErrors.termMonths = 'Maximum term is 60 months';
    return newErrors;
  }, []);

  const handleSliderChange = (field: keyof CalculatorInput, value: number) => {
    const newInput = { ...localInput, [field]: value };
    setLocalInput(newInput);
    const newErrors = validate(newInput);
    setErrors(newErrors);
    if (Object.keys(newErrors).length === 0) {
      onCalculatorChange(newInput);
    }
  };

  const handleInputChange = (field: keyof CalculatorInput, value: string) => {
    let numValue = 0;
    if (field === 'principalCents') {
      numValue = Math.round(parseFloat(value) * 100);
    } else if (field === 'rateBps') {
      numValue = Math.round(parseFloat(value) * 100);
    } else {
      numValue = parseInt(value) || 0;
    }
    handleSliderChange(field, numValue);
  };

  const formatSliderValue = (field: keyof CalculatorInput, value: number): string => {
    if (field === 'principalCents') return formatZarCents(value);
    if (field === 'rateBps') return `${(value / 100).toFixed(2)}%`;
    return `${value} months`;
  };

  const sliderConfigs = [
    { 
      field: 'principalCents' as keyof CalculatorInput, 
      label: 'Principal (ZAR)', 
      min: 2500000, 
      max: 50000000, 
      step: 50000,
      format: (v: number) => formatZarCents(v),
    },
    { 
      field: 'rateBps' as keyof CalculatorInput, 
      label: 'Interest Rate (% p.a.)', 
      min: 950, 
      max: 1650, 
      step: 10,
      format: (v: number) => `${(v / 100).toFixed(2)}%`,
    },
    { 
      field: 'termMonths' as keyof CalculatorInput, 
      label: 'Term (months)', 
      min: 12, 
      max: 60, 
      step: 1,
      format: (v: number) => `${v} months`,
    },
  ];

  const totalPages = Math.ceil(amortizationSchedule.rows.length / ITEMS_PER_PAGE);
  const startIdx = amortizationPage * ITEMS_PER_PAGE;
  const endIdx = Math.min(startIdx + ITEMS_PER_PAGE, amortizationSchedule.rows.length);
  const visibleRows = amortizationSchedule.rows.slice(startIdx, endIdx);

  return (
    <section className="calculator-section" aria-labelledby="calc-heading">
      <div className="workspace-card">
        <div className="workspace-card-header">
          <h3 className="workspace-card-title" id="calc-heading">Solar / SME Loan Calculator</h3>
          <button 
            className="btn btn-outline btn-sm"
            onClick={() => setShowAmortization(!showAmortization)}
            aria-expanded={showAmortization}
            aria-controls="amortization-table"
          >
            {showAmortization ? 'Hide' : 'Show'} Amortization
          </button>
        </div>
        <div className="workspace-card-body">
          <div className="space-y-lg">
            <div className="grid grid-2 gap-lg">
              {sliderConfigs.map((config) => (
                <div key={config.field} className="slider-group">
                  <div className="slider-label-row">
                    <label htmlFor={config.field} className="label mb-0">{config.label}</label>
                    <span className="slider-value" id={`${config.field}-value`}>
                      {config.format(localInput[config.field])}
                    </span>
                  </div>
                  <input
                    type="range"
                    id={config.field}
                    className="slider-input"
                    min={config.min}
                    max={config.max}
                    step={config.step}
                    value={localInput[config.field]}
                    onChange={(e) => handleSliderChange(config.field, parseInt(e.target.value))}
                    onInput={(e) => {
                      const val = parseInt(e.target.value);
                      document.getElementById(`${config.field}-value`)!.textContent = config.format(val);
                    }}
                    aria-describedby={`${config.field}-value`}
                  />
                  <input
                    type="text"
                    className={`input mt-xs ${errors[config.field] ? 'input-error' : ''}`}
                    value={config.field === 'principalCents' 
                      ? (localInput[config.field] / 100).toFixed(2)
                      : config.field === 'rateBps'
                        ? (localInput[config.field] / 100).toFixed(2)
                        : localInput[config.field]}
                    onChange={(e) => handleInputChange(config.field, e.target.value)}
                    onBlur={() => {
                      const newErrors = validate(localInput);
                      setErrors(newErrors);
                      if (Object.keys(newErrors).length === 0) {
                        onCalculatorChange(localInput);
                      }
                    }}
                    aria-label={config.label}
                    aria-invalid={errors[config.field] ? 'true' : 'false'}
                    aria-describedby={errors[config.field] ? `${config.field}-error` : undefined}
                  />
                  {errors[config.field] && (
                    <p id={`${config.field}-error`} className="error-message">{errors[config.field]}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="calculator-visualization" role="img" aria-label="Principal vs Interest visualization">
              <svg className="visualization-svg" viewBox="0 0 400 180" preserveAspectRatio="xMidYMid meet">
                <defs>
                  <linearGradient id="principalGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0.5" />
                  </linearGradient>
                  <linearGradient id="interestGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-warning)" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="var(--color-warning)" stopOpacity="0.5" />
                  </linearGradient>
                </defs>
                <rect x="20" y="20" width="360" height="100" rx="8" ry="8" fill="var(--color-border)" />
                {localInput.principalCents > 0 && (
                  <>
                    <rect 
                      x="20" 
                      y="20" 
                      width={Math.max(0, 360 * (localInput.principalCents / (localInput.principalCents + loanOutput.totalInterestCents)))} 
                      height="100" 
                      rx="8" 
                      ry="8" 
                      fill="url(#principalGradient)" 
                    />
                    <rect 
                      x={20 + 360 * (localInput.principalCents / (localInput.principalCents + loanOutput.totalInterestCents))} 
                      y="20" 
                      width={Math.max(0, 360 * (loanOutput.totalInterestCents / (localInput.principalCents + loanOutput.totalInterestCents)))} 
                      height="100" 
                      rx="8" 
                      ry="8" 
                      fill="url(#interestGradient)" 
                    />
                  </>
                )}
                <text x="40" y="65" fill="var(--color-text-inverse)" fontFamily="var(--font-sans)" fontSize="14" fontWeight="600" opacity={localInput.principalCents > 0 ? 1 : 0}>
                  Principal: {formatZarCents(localInput.principalCents)}
                </text>
                <text x="40" y="90" fill="var(--color-text-inverse)" fontFamily="var(--font-sans)" fontSize="14" fontWeight="600" opacity={loanOutput.totalInterestCents > 0 ? 1 : 0}>
                  Interest: {formatZarCents(loanOutput.totalInterestCents)}
                </text>
                <text x="200" y="145" fill="var(--color-text-muted)" fontFamily="var(--font-sans)" fontSize="12" textAnchor="middle">
                  Total Cost: {formatZarCents(loanOutput.totalCostCents)} over {localInput.termMonths} months
                </text>
              </svg>
            </div>

            <div className="grid grid-2 gap-md">
              <div className="card p-md">
                <p className="text-sm text-muted mb-xs">Monthly Payment</p>
                <p className="text-2xl font-bold font-mono text-primary">{formatZarCents(loanOutput.monthlyPaymentCents)}</p>
              </div>
              <div className="card p-md">
                <p className="text-sm text-muted mb-xs">Total Interest</p>
                <p className="text-2xl font-bold font-mono text-warning">{formatZarCents(loanOutput.totalInterestCents)}</p>
              </div>
              <div className="card p-md">
                <p className="text-sm text-muted mb-xs">Total Cost</p>
                <p className="text-2xl font-bold font-mono">{formatZarCents(loanOutput.totalCostCents)}</p>
              </div>
              <div className="card p-md">
                <p className="text-sm text-muted mb-xs">Term</p>
                <p className="text-2xl font-bold font-mono">{localInput.termMonths} months</p>
              </div>
            </div>

            {showAmortization && (
              <div id="amortization-table" className="amortization-table-container" role="region" aria-label="Amortization schedule">
                <table className="amortization-table" role="table">
                  <thead>
                    <tr>
                      <th scope="col">Month</th>
                      <th scope="col" className="text-right">Opening Balance</th>
                      <th scope="col" className="text-right principal-col">Principal</th>
                      <th scope="col" className="text-right interest-col">Interest</th>
                      <th scope="col" className="text-right balance-col">Closing Balance</th>
                      <th scope="col" className="text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.map((row) => (
                      <tr key={row.month} className={`${row.status}-row`}>
                        <td className="font-mono font-semibold">{row.month}</td>
                        <td className="text-right font-mono">{formatZarCents(row.openingBalanceCents)}</td>
                        <td className="text-right principal-col font-mono">{formatZarCents(row.principalCents)}</td>
                        <td className="text-right interest-col font-mono">{formatZarCents(row.interestCents)}</td>
                        <td className="text-right balance-col font-mono">{formatZarCents(row.closingBalanceCents)}</td>
                        <td className="text-center">
                          <span className={`status-pill ${row.status}`}>{row.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {totalPages > 1 && (
                  <div className="flex justify-center gap-sm mt-md">
                    <button 
                      className="btn btn-outline btn-sm"
                      onClick={() => setAmortizationPage(p => Math.max(0, p - 1))}
                      disabled={amortizationPage === 0}
                      aria-label="Previous page"
                    >
                      Previous
                    </button>
                    <span className="flex items-center text-sm text-muted">
                      Page {amortizationPage + 1} of {totalPages}
                    </span>
                    <button 
                      className="btn btn-outline btn-sm"
                      onClick={() => setAmortizationPage(p => Math.min(totalPages - 1, p + 1))}
                      disabled={amortizationPage === totalPages - 1}
                      aria-label="Next page"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function QuoteSection({ quoteRows, setQuoteRows }: { quoteRows: QuoteRow[]; setQuoteRows: React.Dispatch<React.SetStateAction<QuoteRow[]>> }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Partial<QuoteRow>>({});
  const quoteData = useMemo(() => calculateQuoteTotals(quoteRows), [quoteRows]);

  const addRow = () => {
    const newRow: QuoteRow = {
      item: '',
      qty: 1,
      unitPriceCents: 0,
      totalCents: 0,
      _tempId: `temp-${Date.now()}`,
    };
    setQuoteRows((prev) => [...prev, newRow]);
    setEditingId(newRow._tempId!);
    setEditValues({ item: '', qty: 1, unitPriceCents: 0 });
  };

  const startEdit = (row: QuoteRow) => {
    setEditingId(row._tempId || row.item);
    setEditValues({ item: row.item, qty: row.qty, unitPriceCents: row.unitPriceCents });
  };

  const saveEdit = (id: string) => {
    if (!editValues.item?.trim()) return;
    const totalCents = (editValues.qty || 1) * (editValues.unitPriceCents || 0);
    setQuoteRows((prev) =>
      prev.map((r) => (r._tempId === id || r.item === id ? { ...r, ...editValues, totalCents, _tempId: undefined } : r))
    );
    setEditingId(null);
    setEditValues({});
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditValues({});
  };

  const deleteRow = (id: string) => {
    setQuoteRows((prev) => prev.filter((r) => r._tempId !== id && r.item !== id));
  };

  const handleEditChange = (field: keyof QuoteRow, value: string | number) => {
    const numValue = typeof value === 'string' ? (field === 'item' ? value : parseFloat(value) || 0) : value;
    setEditValues((prev) => ({ ...prev, [field]: numValue }));
  };

  return (
    <section className="mt-lg animate-slide-up" aria-labelledby="quote-heading">
      <div className="workspace-card">
        <div className="workspace-card-header">
          <h3 className="workspace-card-title" id="quote-heading">Quote Generator</h3>
        </div>
        <div className="workspace-card-body">
          <div className="space-y-md">
            <div className="flex justify-between items-center">
              <h4 className="font-semibold">Quote Items</h4>
              <button type="button" className="btn btn-primary btn-sm" onClick={addRow}>+ Add Item</button>
            </div>

            <div className="table-container">
              <table className="table" role="table">
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col" className="text-center">Qty</th>
                    <th scope="col" className="text-right">Unit Price</th>
                    <th scope="col" className="text-right">Total</th>
                    <th scope="col"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {quoteRows.map((row, index) => {
                    const id = row._tempId || row.item;
                    const isEditing = editingId === id;

                    if (isEditing) {
                      return (
                        <tr key={id}>
                          <td>
                            <input
                              type="text"
                              className="input"
                              value={editValues.item || ''}
                              onChange={(e) => handleEditChange('item', e.target.value)}
                              autoFocus
                              aria-label="Item name"
                            />
                          </td>
                          <td className="text-center">
                            <input
                              type="number"
                              className="input"
                              style={{ width: '70px' }}
                              value={editValues.qty || 1}
                              onChange={(e) => handleEditChange('qty', parseInt(e.target.value) || 1)}
                              min="1"
                              aria-label="Quantity"
                            />
                          </td>
                          <td className="text-right">
                            <input
                              type="number"
                              className="input"
                              style={{ width: '120px' }}
                              value={(editValues.unitPriceCents || 0) / 100}
                              onChange={(e) => handleEditChange('unitPriceCents', Math.round(parseFloat(e.target.value) * 100))}
                              step="0.01"
                              min="0"
                              aria-label="Unit price in ZAR"
                            />
                          </td>
                          <td className="text-right font-mono font-semibold">
                            {formatZarCents(((editValues.qty || 1) * (editValues.unitPriceCents || 0)))}
                          </td>
                          <td>
                            <div className="flex gap-xs justify-end">
                              <button 
                                type="button" 
                                className="btn btn-primary btn-sm" 
                                onClick={() => saveEdit(id)}
                                aria-label="Save"
                              >✓</button>
                              <button 
                                type="button" 
                                className="btn btn-ghost btn-sm" 
                                onClick={cancelEdit}
                                aria-label="Cancel"
                              >✕</button>
                            </div>
                          </td>
                        </tr>
                      );
                    }

                    return (
                      <tr key={id}>
                        <td>{row.item || <span className="text-muted">New item</span>}</td>
                        <td className="text-center">{row.qty}</td>
                        <td className="text-right font-mono">{formatZarCents(row.unitPriceCents)}</td>
                        <td className="text-right font-mono font-semibold">{formatZarCents(row.totalCents)}</td>
                        <td>
                          <div className="flex gap-xs justify-end">
                            <button 
                              type="button" 
                              className="btn btn-ghost btn-sm" 
                              onClick={() => startEdit(row)}
                              aria-label={`Edit ${row.item}`}
                            >✎</button>
                            <button 
                              type="button" 
                              className="btn btn-ghost btn-sm text-error" 
                              onClick={() => deleteRow(id)}
                              aria-label={`Delete ${row.item}`}
                            >🗑</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="card p-md">
              <div className="grid grid-2 gap-md">
                <div>
                  <p className="text-sm text-muted">Subtotal</p>
                  <p className="text-xl font-bold font-mono">{formatZarCents(quoteData.subtotalCents)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted">VAT (15%)</p>
                  <p className="text-xl font-bold font-mono text-warning">{formatZarCents(quoteData.taxCents)}</p>
                </div>
                <div className="col-span-2 pt-md border-t border-border">
                  <p className="text-sm text-muted">Total</p>
                  <p className="text-2xl font-bold font-mono text-primary">{formatZarCents(quoteData.totalCents)}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ChartComponent({ data }: { data: ChartData }) {
  const { type, dataPoints, title, xAxisLabel, yAxisLabel } = data;
  const maxValue = Math.max(...dataPoints.map((d) => d.value), 1);
  const width = 800;
  const height = 300;
  const padding = 60;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  const barWidth = type === 'bar' ? chartWidth / dataPoints.length * 0.7 : 0;

  const getY = (value: number) => padding + chartHeight - (value / maxValue) * chartHeight;
  const getX = (index: number) => padding + index * (chartWidth / dataPoints.length) + (chartWidth / dataPoints.length) / 2;

  return (
    <div className="chart-container" role="img" aria-label={title || 'Chart'}>
      {title && <h3 className="chart-title">{title}</h3>}
      <svg className="chart-svg" viewBox={`0 0 ${width} ${height}`} width="100%" height="100%">
        <defs>
          <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.8" />
            <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0.4" />
          </linearGradient>
        </defs>
        
        <g className="chart-grid" stroke="var(--color-border)" strokeWidth="1">
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
            <line
              key={ratio}
              x1={padding}
              y1={padding + chartHeight * ratio}
              x2={width - padding}
              y2={padding + chartHeight * ratio}
            />
          ))}
        </g>

        {type === 'bar' && (
          <g>
            {dataPoints.map((point, index) => {
              const x = padding + index * (chartWidth / dataPoints.length) + (chartWidth / dataPoints.length - barWidth) / 2;
              const y = getY(point.value);
              const h = (point.value / maxValue) * chartHeight;
              return (
                <rect
                  key={point.label}
                  className="chart-bar"
                  x={x}
                  y={y}
                  width={barWidth}
                  height={h}
                  fill={point.color || 'var(--color-primary)'}
                  rx={4}
                  ry={4}
                />
              );
            })}
          </g>
        )}

        {type === 'line' && (
          <g>
            <path
              className="chart-line"
              stroke="var(--color-primary)"
              d={`M${dataPoints.map((point, i) => `${getX(i)},${getY(point.value)}`).join(' L')}`}
            />
            {dataPoints.map((point, index) => (
              <circle
                key={point.label}
                className="chart-point"
                cx={getX(index)}
                cy={getY(point.value)}
                r={4}
                fill="var(--color-primary)"
              />
            ))}
          </g>
        )}

        {type === 'pie' && (
          <g transform={`translate(${width / 2}, ${height / 2})`}>
            let cumulativeAngle = -90;
            {dataPoints.map((point, index) => {
              const sliceAngle = (point.value / dataPoints.reduce((sum, d) => sum + d.value, 0)) * 360;
              const startAngle = cumulativeAngle;
              const endAngle = cumulativeAngle + sliceAngle;
              cumulativeAngle = endAngle;
              
              const startRad = (startAngle * Math.PI) / 180;
              const endRad = (endAngle * Math.PI) / 180;
              const radius = Math.min(chartWidth, chartHeight) / 2;
              
              const x1 = radius * Math.cos(startRad);
              const y1 = radius * Math.sin(startRad);
              const x2 = radius * Math.cos(endRad);
              const y2 = radius * Math.sin(endRad);
              const largeArc = sliceAngle > 180 ? 1 : 0;
              
              return (
                <path
                  key={point.label}
                  d={`M0,0 L${x1},${y1} A${radius},${radius} 0 ${largeArc},1 ${x2},${y2} Z`}
                  fill={point.color || `hsl(${(index * 360) / dataPoints.length}, 70%, 50%)`}
                  stroke="var(--color-surface)"
                  strokeWidth={2}
                />
              );
            })}
          </g>
        )}

        <g fontSize="12" fill="var(--color-text-secondary)" fontFamily="var(--font-sans)">
          {type !== 'pie' && dataPoints.map((point, index) => (
            <text
              key={point.label}
              x={getX(index)}
              y={height - padding + 20}
              textAnchor="middle"
              dominantBaseline="hanging"
            >
              {point.label}
            </text>
          ))}
          {type !== 'pie' && [0, 0.25, 0.5, 0.75, 1].map((ratio) => (
            <text
              key={ratio}
              x={padding - 10}
              y={padding + chartHeight * (1 - ratio) + 4}
              textAnchor="end"
              dominantBaseline="middle"
            >
              {formatZarCents(Math.round(maxValue * ratio))}
            </text>
          ))}
        </g>

        {xAxisLabel && (
          <text
            x={width / 2}
            y={height - 10}
            textAnchor="middle"
            fill="var(--color-text-muted)"
            fontSize="12"
            fontFamily="var(--font-sans)"
          >
            {xAxisLabel}
          </text>
        )}

        {yAxisLabel && (
          <text
            x={15}
            y={height / 2}
            textAnchor="middle"
            fill="var(--color-text-muted)"
            fontSize="12"
            fontFamily="var(--font-sans)"
            transform={`rotate(-90, 15, ${height / 2})`}
          >
            {yAxisLabel}
          </text>
        )}
      </svg>
    </div>
  );
}

function SchemaInspector({ 
  spec, 
  calculatorInput, 
  quoteRows,
}: { 
  spec: M3ESpec; 
  calculatorInput: CalculatorInput; 
  quoteRows: QuoteRow[];
}) {
  const [activeTab, setActiveTab] = useState<'schema' | 'tree' | 'shortcode'>('schema');
  const [jsonText, setJsonText] = useState('');
  const [validation, setValidation] = useState<SchemaValidationResult>({ valid: true, errors: [], warnings: [] });
  const [selectedComponent, setSelectedComponent] = useState<string | null>(null);

  const componentSchemas = useMemo(() => {
    const schemas: Record<string, unknown> = {};
    spec.components.forEach((comp) => {
      const exampleData: Record<string, unknown> = {};
      Object.entries(comp.schema.properties).forEach(([key, prop]) => {
        if (prop.type === 'string') {
          exampleData[key] = prop.enum ? prop.enum[0] : `example-${key}`;
        } else if (prop.type === 'number') {
          exampleData[key] = prop.minimum ?? 0;
        } else if (prop.type === 'boolean') {
          exampleData[key] = false;
        } else if (prop.type === 'array') {
          exampleData[key] = [];
        } else if (prop.type === 'object') {
          exampleData[key] = {};
        }
      });
      schemas[comp.id] = exampleData;
    });
    return schemas;
  }, [spec]);

  const fullSchema = useMemo(() => ({
    version: spec.version,
    components: spec.components.map(c => ({
      id: c.id,
      type: c.type,
      layout: c.layout,
      title: c.title,
      description: c.description,
      schema: c.schema,
      exampleData: componentSchemas[c.id],
    })),
    calculatorInput,
    quoteRows,
  }), [spec, componentSchemas, calculatorInput, quoteRows]);

  useEffect(() => {
    const text = JSON.stringify(fullSchema, null, 2);
    setJsonText(text);
    const result = validateSchema(
      { type: 'object', properties: {}, required: [] },
      fullSchema
    );
    setValidation(result);
  }, [fullSchema]);

  const handleJsonChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setJsonText(text);
    try {
      const parsed = JSON.parse(text);
      const result = validateSchema(
        { type: 'object', properties: {}, required: [] },
        parsed
      );
      setValidation(result);
    } catch {
      setValidation({ valid: false, errors: ['Invalid JSON syntax'], warnings: [] });
    }
  };

  const shortcode = generateWPShortcode(DEFAULT_PRESET, { 
    principal: calculatorInput.principalCents / 100,
    rate: calculatorInput.rateBps / 100,
    term: calculatorInput.termMonths,
  });

  return (
    <section className="schema-inspector" aria-labelledby="schema-heading">
      <div className="workspace-card">
        <div className="workspace-card-header">
          <h3 className="workspace-card-title" id="schema-heading">Live Schema Inspector</h3>
        </div>
        <div className="workspace-card-body">
          <div className="schema-tabs" role="tablist" aria-label="Schema inspector tabs">
            <button 
              role="tab" 
              aria-selected={activeTab === 'schema'}
              aria-controls="schema-panel"
              id="schema-tab"
              className={`schema-tab ${activeTab === 'schema' ? 'active' : ''}`}
              onClick={() => setActiveTab('schema')}
            >
              JSON Schema
            </button>
            <button 
              role="tab" 
              aria-selected={activeTab === 'tree'}
              aria-controls="tree-panel"
              id="tree-tab"
              className={`schema-tab ${activeTab === 'tree' ? 'active' : ''}`}
              onClick={() => setActiveTab('tree')}
            >
              Component Tree
            </button>
            <button 
              role="tab" 
              aria-selected={activeTab === 'shortcode'}
              aria-controls="shortcode-panel"
              id="shortcode-tab"
              className={`schema-tab ${activeTab === 'shortcode' ? 'active' : ''}`}
              onClick={() => setActiveTab('shortcode')}
            >
              WP Shortcode
            </button>
          </div>

          <div role="tabpanel" id="schema-panel" aria-labelledby="schema-tab" className={`schema-tab-content ${activeTab === 'schema' ? 'active' : ''}`}>
            <div className="json-editor-container">
              <div className={`validation-badge ${validation.valid ? 'valid' : validation.errors.length > 0 ? 'invalid' : 'warning'}`}>
                {validation.valid ? '✓ Valid JSON Schema' : validation.errors.length > 0 ? `✗ ${validation.errors.length} error(s)` : `⚠ ${validation.warnings.length} warning(s)`}
              </div>
              <textarea
                className={`json-editor-textarea ${validation.valid ? 'valid' : 'error'}`}
                value={jsonText}
                onChange={handleJsonChange}
                placeholder="Edit JSON schema..."
                spellCheck={false}
                aria-label="JSON Schema Editor"
                aria-describedby="validation-status"
              />
              <div id="validation-status" className="sr-only" aria-live="polite">
                {validation.valid ? 'Schema is valid' : validation.errors.join(', ')}
              </div>
              {validation.errors.length > 0 && (
                <div className="text-error text-sm space-y-xs">
                  {validation.errors.map((err, i) => <div key={i}>• {err}</div>)}
                </div>
              )}
            </div>
          </div>

          <div role="tabpanel" id="tree-panel" aria-labelledby="tree-tab" className={`schema-tab-content ${activeTab === 'tree' ? 'active' : ''}`}>
            <div className="component-tree">
              {spec.components.map((comp) => (
                <div
                  key={comp.id}
                  className={`component-tree-item ${selectedComponent === comp.id ? 'active' : ''}`}
                  onClick={() => setSelectedComponent(selectedComponent === comp.id ? null : comp.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelectedComponent(selectedComponent === comp.id ? null : comp.id); }}
                  aria-expanded={selectedComponent === comp.id}
                >
                  <div className="component-tree-icon" aria-hidden="true">
                    {comp.type === 'calculator' ? '🧮' : comp.type === 'quote-table' ? '📋' : comp.type === 'chart' ? '📊' : '📈'}
                  </div>
                  <span className="component-tree-label">{comp.title || comp.id}</span>
                  <span className="component-tree-type">{comp.type}</span>
                </div>
              ))}
            </div>
            {selectedComponent && (
              <div className="card p-md mt-md animate-fade-in">
                <h4 className="font-semibold mb-sm">Component Details</h4>
                <pre className="font-mono text-xs text-muted overflow-auto max-h-64">
                  {JSON.stringify(spec.components.find(c => c.id === selectedComponent), null, 2)}
                </pre>
              </div>
            )}
          </div>

          <div role="tabpanel" id="shortcode-panel" aria-labelledby="shortcode-tab" className={`schema-tab-content ${activeTab === 'shortcode' ? 'active' : ''}`}>
            <div className="wp-shortcode-preview" aria-label="WordPress shortcode preview">
              {shortcode.shortcode}
            </div>
            <button 
              className="btn btn-primary btn-sm shortcode-copy-btn"
              onClick={() => navigator.clipboard.writeText(shortcode.shortcode)}
              aria-label="Copy shortcode to clipboard"
            >
              Copy Shortcode
            </button>
            <p className="text-sm text-muted mt-sm">
              Paste this shortcode into any WordPress page or post to embed the PyCentric GenUI component.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function POPIAConsentCard({ calculatorInput, quoteData }: { calculatorInput: CalculatorInput; quoteData: QuoteTableData }) {
  const consent: POPIAConsentSummary = {
    consentGiven: true,
    consentDate: new Date().toISOString().split('T')[0],
    purpose: 'Solar loan affordability assessment and quote generation',
    dataCategories: ['Financial information', 'Contact details', 'Property address', 'Energy consumption data'],
    retentionPeriod: '7 years per National Credit Act and POPIA requirements',
    thirdPartySharing: true,
  };

  return (
    <section className="mt-lg animate-slide-up" aria-labelledby="popia-heading">
      <div className="popia-consent-card">
        <div className="popia-consent-header">
          <div className="popia-consent-icon" aria-hidden="true">🛡</div>
          <div>
            <h3 className="popia-consent-title" id="popia-heading">POPIA Consent Summary</h3>
            <p className="popia-consent-desc">
              This summary outlines how your personal information is processed in accordance with the Protection of Personal Information Act (POPIA).
            </p>
          </div>
        </div>
        <div className="popia-consent-details">
          <div className="popia-consent-row">
            <span className="popia-consent-label">Status</span>
            <span className="popia-consent-value flex-1">
              <span className={`popia-consent-status ${consent.consentGiven ? 'granted' : 'denied'}`}>
                {consent.consentGiven ? 'Consent Granted' : 'Consent Not Granted'}
              </span>
            </span>
          </div>
          <div className="popia-consent-row">
            <span className="popia-consent-label">Consent Date</span>
            <span className="popia-consent-value font-mono">{consent.consentDate}</span>
          </div>
          <div className="popia-consent-row">
            <span className="popia-consent-label">Purpose</span>
            <span className="popia-consent-value">{consent.purpose}</span>
          </div>
          <div className="popia-consent-row">
            <span className="popia-consent-label">Data Categories</span>
            <span className="popia-consent-value">{consent.dataCategories.join(', ')}</span>
          </div>
          <div className="popia-consent-row">
            <span className="popia-consent-label">Retention</span>
            <span className="popia-consent-value">{consent.retentionPeriod}</span>
          </div>
          <div className="popia-consent-row">
            <span className="popia-consent-label">Third Party Sharing</span>
            <span className="popia-consent-value">
              <span className={`popia-consent-status ${consent.thirdPartySharing ? 'granted' : 'denied'}`}>
                {consent.thirdPartySharing ? 'Yes (Credit bureaus, SARS)' : 'No'}
              </span>
            </span>
          </div>
        </div>
        <div className="popia-consent-actions">
          <button className="btn btn-outline btn-sm">Download Consent Record</button>
          <button className="btn btn-primary btn-sm">Manage Preferences</button>
        </div>
      </div>
    </section>
  );
}

function ComponentRenderer({ 
  component, 
  spec,
  calculatorInput,
  onCalculatorChange,
  quoteRows,
  setQuoteRows,
  chartData,
}: {
  component: M3EComponent;
  spec: M3ESpec;
  calculatorInput: CalculatorInput;
  onCalculatorChange: (input: CalculatorInput) => void;
  quoteRows: QuoteRow[];
  setQuoteRows: React.Dispatch<React.SetStateAction<QuoteRow[]>>;
  chartData: ChartData;
}) {
  switch (component.type) {
    case 'kpi-card':
      return <KPISection spec={spec} kpiData={INITIAL_KPI_DATA} />;
    
    case 'calculator':
      return <CalculatorSection calculatorInput={calculatorInput} onCalculatorChange={onCalculatorChange} quoteData={calculateQuoteTotals(quoteRows)} />;
    
    case 'quote-table':
      return <QuoteSection quoteRows={quoteRows} setQuoteRows={setQuoteRows} />;
    
    case 'chart':
      return (
        <section className="mt-lg animate-slide-up" aria-labelledby={`chart-${component.id}`}>
          <div className="workspace-card">
            <div className="workspace-card-header">
              <h3 className="workspace-card-title" id={`chart-${component.id}`}>{component.title}</h3>
              {component.description && <p className="text-sm text-muted mt-xs">{component.description}</p>}
            </div>
            <div className="workspace-card-body">
              <ChartComponent data={chartData} />
            </div>
          </div>
        </section>
      );
    
    default:
      return null;
  }
}

function App() {
  const [config, setConfig] = useState<M3EConfig>({
    theme: 'auto',
    specUrl: '',
    streaming: false,
    offline: true,
    calmMode: false,
  });
  
  const [activePreset, setActivePreset] = useState<PresetId>(DEFAULT_PRESET);
  const [spec] = useState<M3ESpec>(DEFAULT_SPEC);
  const [calculatorInput, setCalculatorInput] = useState<CalculatorInput>(PRESETS[DEFAULT_PRESET].calculatorInput);
  const [quoteRows, setQuoteRows] = useState<QuoteRow[]>(PRESETS[DEFAULT_PRESET].quoteRows);
  const [chartData] = useState<ChartData>(INITIAL_CHART_DATA);
  const [componentStates, setComponentStates] = useState<Record<string, ComponentState>>({});

  const quoteData = useMemo(() => calculateQuoteTotals(quoteRows), [quoteRows]);

  const handlePresetChange = useCallback((presetId: PresetId) => {
    setActivePreset(presetId);
    setCalculatorInput(PRESETS[presetId].calculatorInput);
    setQuoteRows(PRESETS[presetId].quoteRows);
  }, []);

  const handleCalculatorChange = useCallback((input: CalculatorInput) => {
    setCalculatorInput(input);
    setComponentStates((prev) => ({
      ...prev,
      'loan-calculator': {
        values: input,
        errors: {},
        dirty: true,
        submitting: false,
      },
    }));
  }, []);

  const handleQuoteChange = useCallback((rows: QuoteRow[]) => {
    setQuoteRows(rows);
    setComponentStates((prev) => ({
      ...prev,
      'quote-table': {
        values: { rows },
        errors: {},
        dirty: true,
        submitting: false,
      },
    }));
  }, []);

  return (
    <ThemeProvider config={config}>
      <div className="studio-app">
        <header className="studio-header">
          <div className="container studio-header-inner">
            <div className="studio-brand">
              <div className="studio-logo" aria-hidden="true">PG</div>
              <h1 className="studio-title">PyCentric GenUI Studio</h1>
              <span className="studio-version">v0.2.0</span>
            </div>
            <div className="studio-header-actions">
              <div className="preset-selector">
                <label htmlFor="preset-select" className="mobile-hidden">Preset:</label>
                <select
                  id="preset-select"
                  value={activePreset}
                  onChange={(e) => handlePresetChange(e.target.value as PresetId)}
                  aria-label="JSON Schema Preset"
                >
                  {Object.values(PRESETS).map((preset) => (
                    <option key={preset.id} value={preset.id}>{preset.name}</option>
                  ))}
                </select>
              </div>
              <div className="theme-toggle-group" role="group" aria-label="Theme selection">
                {(['light', 'dark', 'high-contrast'] as ThemeMode[]).map((theme) => (
                  <button
                    key={theme}
                    className={`theme-toggle-btn ${config.theme === theme ? 'active' : ''}`}
                    onClick={() => setConfig({ ...config, theme })}
                    aria-pressed={config.theme === theme}
                  >
                    {theme.charAt(0).toUpperCase() + theme.slice(1).replace('-', ' ')}
                  </button>
                ))}
              </div>
              <label className="calm-toggle">
                <input
                  type="checkbox"
                  checked={config.calmMode}
                  onChange={(e) => setConfig({ ...config, calmMode: e.target.checked })}
                  aria-label="Calm Mode"
                />
                <span>Calm Mode</span>
              </label>
              <button className="btn btn-primary export-btn" aria-label="Export JSON or WordPress shortcode">
                Export
              </button>
            </div>
          </div>
        </header>

        <main className="studio-workspace container" role="main">
          <ExecutiveKPIStrip calculatorInput={calculatorInput} quoteData={quoteData} />
          
          <div className="workspace-grid">
            <div className="workspace-col">
              {spec.components
                .filter((component) => component.type !== 'kpi-card')
                .map((component) => (
                <div key={component.id}>
                  <ComponentRenderer
                    component={component}
                    spec={spec}
                    calculatorInput={calculatorInput}
                    onCalculatorChange={handleCalculatorChange}
                    quoteRows={quoteRows}
                    setQuoteRows={handleQuoteChange}
                    chartData={chartData}
                  />
                </div>
              ))}
            </div>
            <div className="workspace-col">
              <SchemaInspector spec={spec} calculatorInput={calculatorInput} quoteRows={quoteRows} />
              <POPIAConsentCard calculatorInput={calculatorInput} quoteData={quoteData} />
            </div>
          </div>
        </main>

        <footer className="studio-footer">
          <div className="container studio-footer-inner">
            <p>PyCentric Generative UI Studio - MIT Licensed</p>
            <div className="studio-footer-links">
              <a href="#">Documentation</a>
              <a href="#">API Reference</a>
              <a href="#">GitHub</a>
              <span>Zero-dep • Static Export • Afrihost Ready • ZAR Cents Invariant</span>
            </div>
          </div>
        </footer>
      </div>
    </ThemeProvider>
  );
}

export default App;