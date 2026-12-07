import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  type M3EConfig,
  type M3ESpec,
  type M3EComponent,
  type M3EChunk,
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

const INITIAL_CALCULATOR_INPUT: CalculatorInput = {
  principalCents: 50000000,
  rateBps: 1200,
  termMonths: 240,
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

function ThemeToggle({ config, onChange }: { config: M3EConfig; onChange: (config: Partial<M3EConfig>) => void }) {
  const themes: { value: ThemeMode; label: string }[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'high-contrast', label: 'High Contrast' },
    { value: 'auto', label: 'Auto' },
  ];

  return (
    <div className="flex items-center gap-sm">
      <label htmlFor="theme-select" className="label">Theme</label>
      <select
        id="theme-select"
        className="input"
        value={config.theme}
        onChange={(e) => onChange({ theme: e.target.value as ThemeMode })}
        style={{ width: 'auto', minWidth: '160px' }}
      >
        {themes.map((t) => (
          <option key={t.value} value={t.value}>{t.label}</option>
        ))}
      </select>
      <label className="flex items-center gap-xs cursor-pointer">
        <input
          type="checkbox"
          className="input"
          style={{ width: '18px', height: '18px' }}
          checked={config.calmMode}
          onChange={(e) => onChange({ calmMode: e.target.checked })}
        />
        <span className="text-sm">Calm Mode</span>
      </label>
    </div>
  );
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

function CalculatorForm({ 
  initialValues, 
  onCalculate 
}: { 
  initialValues: CalculatorInput; 
  onCalculate: (input: CalculatorInput) => void;
}) {
  const [values, setValues] = useState<CalculatorInput>(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<CalculatorOutput | null>(null);

  const validate = useCallback((input: CalculatorInput) => {
    const newErrors: Record<string, string> = {};
    if (input.principalCents < 10000) newErrors.principalCents = 'Minimum loan amount is R100.00';
    if (input.principalCents > 1000000000) newErrors.principalCents = 'Maximum loan amount is R10,000,000.00';
    if (input.rateBps < 0) newErrors.rateBps = 'Interest rate cannot be negative';
    if (input.rateBps > 3000) newErrors.rateBps = 'Maximum interest rate is 30.00%';
    if (input.termMonths < 1) newErrors.termMonths = 'Minimum term is 1 month';
    if (input.termMonths > 360) newErrors.termMonths = 'Maximum term is 360 months (30 years)';
    return newErrors;
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors = validate(values);
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setErrors({});
    onCalculate(values);
    setResult(calculateLoanPayment(values));
  };

  const handleChange = (field: keyof CalculatorInput, value: string | number) => {
    const numValue = typeof value === 'string' ? parseFloat(value) || 0 : value;
    setValues((prev) => ({ ...prev, [field]: numValue }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-md" noValidate>
      <div>
        <label htmlFor="principal" className="label">Loan Amount (ZAR)</label>
        <input
          id="principal"
          type="number"
          className={`input ${errors.principalCents ? 'input-error' : ''}`}
          value={fromZarCents(values.principalCents).toFixed(2)}
          onChange={(e) => handleChange('principalCents', toZarCents(parseFloat(e.target.value) || 0))}
          step="0.01"
          min="100"
          max="10000000"
          aria-describedby={errors.principalCents ? 'principal-error' : undefined}
        />
        {errors.principalCents && (
          <p id="principal-error" className="error-message">{errors.principalCents}</p>
        )}
      </div>

      <div>
        <label htmlFor="rate" className="label">Annual Interest Rate (%)</label>
        <input
          id="rate"
          type="number"
          className={`input ${errors.rateBps ? 'input-error' : ''}`}
          value={(values.rateBps / 100).toFixed(2)}
          onChange={(e) => handleChange('rateBps', Math.round(parseFloat(e.target.value) * 100))}
          step="0.01"
          min="0"
          max="30"
          aria-describedby={errors.rateBps ? 'rate-error' : undefined}
        />
        {errors.rateBps && <p id="rate-error" className="error-message">{errors.rateBps}</p>}
      </div>

      <div>
        <label htmlFor="term" className="label">Loan Term (Months)</label>
        <input
          id="term"
          type="number"
          className={`input ${errors.termMonths ? 'input-error' : ''}`}
          value={values.termMonths}
          onChange={(e) => handleChange('termMonths', parseInt(e.target.value) || 0)}
          min="1"
          max="360"
          aria-describedby={errors.termMonths ? 'term-error' : undefined}
        />
        {errors.termMonths && <p id="term-error" className="error-message">{errors.termMonths}</p>}
      </div>

      <div className="flex gap-sm">
        <button type="submit" className="btn btn-primary flex-1">Calculate</button>
        <button 
          type="button" 
          className="btn btn-outline"
          onClick={() => {
            setValues(initialValues);
            setErrors({});
            setResult(null);
            onCalculate(initialValues);
          }}
        >
          Reset
        </button>
      </div>

      {result && (
        <div className="card p-md mt-md animate-fade-in">
          <h3 className="font-semibold mb-md">Results</h3>
          <div className="grid grid-2 gap-md">
            <div>
              <p className="text-sm text-muted">Monthly Payment</p>
              <p className="text-2xl font-bold font-mono text-primary">{formatZarCents(result.monthlyPaymentCents)}</p>
            </div>
            <div>
              <p className="text-sm text-muted">Total Interest</p>
              <p className="text-2xl font-bold font-mono text-warning">{formatZarCents(result.totalInterestCents)}</p>
            </div>
            <div>
              <p className="text-sm text-muted">Total Cost</p>
              <p className="text-2xl font-bold font-mono">{formatZarCents(result.totalCostCents)}</p>
            </div>
            <div>
              <p className="text-sm text-muted">Term</p>
              <p className="text-2xl font-bold font-mono">{values.termMonths} months</p>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

function QuoteTable({ initialRows }: { initialRows: QuoteRow[] }) {
  const [rows, setRows] = useState<QuoteRow[]>(initialRows);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Partial<QuoteRow>>({});
  const quoteData = useMemo(() => calculateQuoteTotals(rows), [rows]);

  const addRow = () => {
    const newRow: QuoteRow = {
      item: '',
      qty: 1,
      unitPriceCents: 0,
      totalCents: 0,
      _tempId: `temp-${Date.now()}`,
    };
    setRows((prev) => [...prev, newRow]);
    setEditingId(newRow._tempId!);
    setEditValues({ item: '', qty: 1, unitPriceCents: 0 });
  };

  const startEdit = (row: QuoteRow) => {
    setEditingId(row._tempId || row.item);
    setEditValues({ item: row.item, qty: row.qty, unitPriceCents: row.unitPriceCents });
  };

  const saveEdit = (id: string) => {
    if (!editValues.item.trim()) return;
    const totalCents = (editValues.qty || 1) * (editValues.unitPriceCents || 0);
    setRows((prev) =>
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
    setRows((prev) => prev.filter((r) => r._tempId !== id && r.item !== id));
  };

  const handleEditChange = (field: keyof QuoteRow, value: string | number) => {
    const numValue = typeof value === 'string' ? (field === 'item' ? value : parseFloat(value) || 0) : value;
    setEditValues((prev) => ({ ...prev, [field]: numValue }));
  };

  return (
    <div className="space-y-md">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Quote Items</h3>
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
            {rows.map((row, index) => {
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
                        onChange={(e) => handleEditChange('unitPriceCents', toZarCents(parseFloat(e.target.value) || 0))}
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
  const barGap = type === 'bar' ? chartWidth / dataPoints.length * 0.3 : 0;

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
                  onMouseEnter={() => {}}
                  onMouseLeave={() => {}}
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
      return (
        <section className="mt-lg animate-slide-up" aria-labelledby={`calc-${component.id}`}>
          <div className="card">
            <div className="card-header">
              <h2 id={`calc-${component.id}`} className="text-xl font-semibold">{component.title}</h2>
              {component.description && <p className="text-sm text-muted mt-xs">{component.description}</p>}
            </div>
            <div className="card-body">
              <CalculatorForm 
                initialValues={calculatorInput} 
                onCalculate={onCalculatorChange} 
              />
            </div>
          </div>
        </section>
      );
    
    case 'quote-table':
      return (
        <section className="mt-lg animate-slide-up" aria-labelledby={`quote-${component.id}`}>
          <div className="card">
            <div className="card-header">
              <h2 id={`quote-${component.id}`} className="text-xl font-semibold">{component.title}</h2>
              {component.description && <p className="text-sm text-muted mt-xs">{component.description}</p>}
            </div>
            <div className="card-body">
              <QuoteTable initialRows={quoteRows} />
            </div>
          </div>
        </section>
      );
    
    case 'chart':
      return (
        <section className="mt-lg animate-slide-up" aria-labelledby={`chart-${component.id}`}>
          <div className="card">
            <div className="card-header">
              <h2 id={`chart-${component.id}`} className="text-xl font-semibold">{component.title}</h2>
              {component.description && <p className="text-sm text-muted mt-xs">{component.description}</p>}
            </div>
            <div className="card-body">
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
  
  const [spec] = useState<M3ESpec>(DEFAULT_SPEC);
  const [calculatorInput, setCalculatorInput] = useState<CalculatorInput>(INITIAL_CALCULATOR_INPUT);
  const [quoteRows, setQuoteRows] = useState<QuoteRow[]>(INITIAL_QUOTE_ROWS);
  const [chartData] = useState<ChartData>(INITIAL_CHART_DATA);
  const [componentStates, setComponentStates] = useState<Record<string, ComponentState>>({});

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
      <div className="min-h-screen flex flex-col">
        <header className="border-b border-border bg-surface/95 backdrop-blur-sm sticky top-0 z-50">
          <div className="container py-sm flex items-center justify-between gap-md flex-wrap">
            <div className="flex items-center gap-md">
              <h1 className="text-xl font-bold text-primary">PyCentric GenUI Studio</h1>
              <span className="badge badge-primary">v0.1.0</span>
            </div>
            <ThemeToggle config={config} onChange={setConfig} />
          </div>
        </header>

        <main className="flex-1 container py-lg" role="main">
          <div className="grid grid-3 gap-lg">
            {spec.components.map((component) => (
              <div key={component.id} className={component.layout === 'full' ? 'col-span-full' : component.layout === 'sidebar' ? 'col-span-1' : ''}>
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
        </main>

        <footer className="border-t border-border bg-surface/50 py-md">
          <div className="container flex flex-col md:flex-row items-center justify-between gap-sm text-sm text-muted">
            <p>PyCentric Generative UI Studio - MIT Licensed</p>
            <p>Zero-dep • Static Export • Afrihost Ready • ZAR Cents Invariant</p>
          </div>
        </footer>
      </div>
    </ThemeProvider>
  );
}

function fromZarCents(cents: number): number {
  return cents / 100;
}

function toZarCents(rand: number): number {
  return Math.round(rand * 100);
}

export default App;