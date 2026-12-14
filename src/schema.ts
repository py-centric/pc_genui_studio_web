export type ThemeMode = 'dark' | 'light' | 'high-contrast';

export type ViewportMode = 'desktop' | 'tablet' | 'mobile';

export type DensityMode = 'standard' | 'compact';

export type RadiusPreset = 'sharp' | 'standard' | 'soft';

export type AccentPreset = 'violet' | 'cobalt' | 'emerald' | 'slate';

export type CanvasViewState = 'live' | 'loading' | 'error';

export interface M3EConfig {
  theme: ThemeMode;
  specUrl: string;
  streaming: boolean;
  offline: boolean;
  density: DensityMode;
  radius: RadiusPreset;
  accent: AccentPreset;
  autoSave: boolean;
}

export interface M3ETokens {
  colors: Record<string, string>;
  spacing: Record<string, string>;
  radius: Record<string, string>;
  font: Record<string, string>;
}

export type ComponentType = 'calculator' | 'quote-table' | 'chart' | 'kpi-card' | 'popia-card';

export type LayoutType = 'card' | 'full' | 'sidebar';

export interface JsonSchemaProperty {
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  format?: string;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  enum?: (string | number)[];
  items?: JsonSchemaProperty;
  properties?: Record<string, JsonSchemaProperty>;
  required?: string[];
}

export interface JsonSchema {
  type: 'object';
  properties: Record<string, JsonSchemaProperty>;
  required?: string[];
  additionalProperties?: boolean;
}

export interface M3EComponent {
  id: string;
  type: ComponentType;
  schema: JsonSchema;
  layout: LayoutType;
  title: string;
  description?: string;
  visible?: boolean;
}

export interface M3ESpec {
  version: number;
  components: M3EComponent[];
  tokens: M3ETokens;
}

export interface QuoteRow {
  item: string;
  qty: number;
  unitPriceCents: number;
  totalCents: number;
  _tempId?: string;
}

export interface QuoteTableData {
  rows: QuoteRow[];
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  currency: 'ZAR';
}

export interface CalculatorInput {
  principalCents: number;
  rateBps: number;
  termMonths: number;
}

export interface CalculatorOutput {
  monthlyPaymentCents: number;
  totalInterestCents: number;
  totalCostCents: number;
}

export interface ChartDataPoint {
  label: string;
  value: number;
  color?: string;
}

export interface ChartData {
  type: 'bar' | 'line';
  dataPoints: ChartDataPoint[];
  title?: string;
  xAxisLabel?: string;
  yAxisLabel?: string;
}

export interface KPICardData {
  label: string;
  value: string;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  unit?: string;
}

export interface ExecutiveKPIData {
  monthlyInstallment: KPICardData;
  totalRepayable: KPICardData;
  effectiveApr: KPICardData;
  eskomSavings5Year: KPICardData;
}

export interface AmortizationRow {
  month: number;
  openingBalanceCents: number;
  principalCents: number;
  interestCents: number;
  closingBalanceCents: number;
  status: 'current' | 'completed' | 'pending';
}

export interface AmortizationSchedule {
  rows: AmortizationRow[];
  totalPrincipalCents: number;
  totalInterestCents: number;
}

export interface SchemaValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface WPShortcodeData {
  shortcode: string;
  attributes: Record<string, string>;
}

export interface POPIAConsentSummary {
  consentGiven: boolean;
  consentDate: string;
  purpose: string;
  dataCategories: string[];
  retentionPeriod: string;
  thirdPartySharing: boolean;
}

export type PresetId =
  | 'sa-sme-solar-loan'
  | 'popia-compliance'
  | 'afrihost-tiered-saas'
  | 'blank-workspace';

export interface PresetConfig {
  id: PresetId;
  name: string;
  workspaceTag: string;
  description: string;
  calculatorInput: CalculatorInput;
  quoteRows: QuoteRow[];
  visibleComponentIds: string[];
}

export interface ContrastCheckItem {
  id: string;
  label: string;
  foreground: string;
  background: string;
  ratio: number;
  passesAA: boolean;
  passesAAA: boolean;
}

export interface PromptMutationResult {
  summary: string;
  presetId?: PresetId;
  calculatorPatch?: Partial<CalculatorInput>;
  appendQuoteRow?: QuoteRow;
  chartType?: 'bar' | 'line';
  theme?: ThemeMode;
  viewport?: ViewportMode;
}

export const ZAR_CENTS_PRECISION = 100;

export function toZarCents(rand: number): number {
  return Math.round(rand * ZAR_CENTS_PRECISION);
}

export function fromZarCents(cents: number): number {
  return cents / ZAR_CENTS_PRECISION;
}

export function formatZarCents(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const absCents = Math.abs(Math.round(cents));
  const rand = Math.floor(absCents / ZAR_CENTS_PRECISION);
  const centsPart = absCents % ZAR_CENTS_PRECISION;
  return `${sign}R${rand.toLocaleString('en-US')}.${centsPart.toString().padStart(2, '0')}`;
}

export function calculateQuoteTotals(rows: QuoteRow[]): QuoteTableData {
  const subtotalCents = rows.reduce((sum, row) => sum + row.totalCents, 0);
  const taxCents = Math.round(subtotalCents * 0.15);
  const totalCents = subtotalCents + taxCents;
  return {
    rows,
    subtotalCents,
    taxCents,
    totalCents,
    currency: 'ZAR',
  };
}

export function calculateLoanPayment(input: CalculatorInput): CalculatorOutput {
  const { principalCents, rateBps, termMonths } = input;
  const safeTerm = Math.max(1, termMonths);
  const monthlyRate = rateBps / 10000 / 12;
  let monthlyPaymentCents: number;

  if (monthlyRate === 0) {
    monthlyPaymentCents = Math.round(principalCents / safeTerm);
  } else {
    monthlyPaymentCents = Math.round(
      (principalCents * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -safeTerm))
    );
  }

  const totalPaidCents = monthlyPaymentCents * safeTerm;
  const totalInterestCents = totalPaidCents - principalCents;
  return {
    monthlyPaymentCents,
    totalInterestCents,
    totalCostCents: totalPaidCents,
  };
}

export function calculateAmortizationSchedule(input: CalculatorInput): AmortizationSchedule {
  const { principalCents, rateBps, termMonths } = input;
  const safeTerm = Math.max(1, termMonths);
  const monthlyRate = rateBps / 10000 / 12;
  const { monthlyPaymentCents } = calculateLoanPayment(input);

  const rows: AmortizationRow[] = [];
  let balanceCents = principalCents;
  let totalPrincipalCents = 0;
  let totalInterestCents = 0;

  for (let month = 1; month <= safeTerm; month++) {
    const interestCents = Math.round(balanceCents * monthlyRate);
    const principalPortion = monthlyPaymentCents - interestCents;
    const closingBalanceCents = Math.max(0, balanceCents - principalPortion);

    rows.push({
      month,
      openingBalanceCents: balanceCents,
      principalCents: principalPortion,
      interestCents,
      closingBalanceCents,
      status: month === safeTerm ? 'completed' : month <= 12 ? 'current' : 'pending',
    });

    totalPrincipalCents += principalPortion;
    totalInterestCents += interestCents;
    balanceCents = closingBalanceCents;
  }

  return { rows, totalPrincipalCents, totalInterestCents };
}

export function calculateEffectiveApr(
  principalCents: number,
  rateBps: number,
  termMonths: number
): number {
  if (principalCents <= 0 || termMonths <= 0) return 0;
  const payment = calculateLoanPayment({ principalCents, rateBps, termMonths });
  const years = termMonths / 12;
  return Math.round((payment.totalInterestCents / principalCents / years) * 10000);
}

export function calculateEskomSavings5Year(monthlyInstallmentCents: number): number {
  const annualEscalation = 0.12;
  let savingsCents = 0;
  let monthlySolarCostCents = monthlyInstallmentCents;

  for (let year = 0; year < 5; year++) {
    savingsCents += monthlySolarCostCents * 12;
    monthlySolarCostCents = Math.round(monthlySolarCostCents * (1 + annualEscalation));
  }

  return savingsCents;
}

export function validateSchema(schema: JsonSchema, data: unknown): SchemaValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    errors.push('Payload must be a JSON object');
    return { valid: false, errors, warnings };
  }

  const dataObj = data as Record<string, unknown>;

  for (const [key, prop] of Object.entries(schema.properties)) {
    const value = dataObj[key];

    if (schema.required?.includes(key) && (value === undefined || value === null)) {
      errors.push(`Required field '${key}' is missing`);
      continue;
    }

    if (value === undefined || value === null) continue;

    switch (prop.type) {
      case 'string':
        if (typeof value !== 'string') {
          errors.push(`Field '${key}' must be a string`);
        } else {
          if (prop.minLength && value.length < prop.minLength) {
            errors.push(`Field '${key}' must be at least ${prop.minLength} characters`);
          }
          if (prop.enum && !prop.enum.includes(value)) {
            errors.push(`Field '${key}' must be one of: ${prop.enum.join(', ')}`);
          }
        }
        break;
      case 'number':
        if (typeof value !== 'number' || Number.isNaN(value)) {
          errors.push(`Field '${key}' must be a number`);
        } else {
          if (prop.minimum !== undefined && value < prop.minimum) {
            errors.push(`Field '${key}' must be at least ${prop.minimum}`);
          }
          if (prop.maximum !== undefined && value > prop.maximum) {
            errors.push(`Field '${key}' must be at most ${prop.maximum}`);
          }
        }
        break;
      case 'boolean':
        if (typeof value !== 'boolean') {
          errors.push(`Field '${key}' must be a boolean`);
        }
        break;
      case 'array':
        if (!Array.isArray(value)) {
          errors.push(`Field '${key}' must be an array`);
        }
        break;
      case 'object':
        if (typeof value !== 'object' || value === null || Array.isArray(value)) {
          errors.push(`Field '${key}' must be an object`);
        }
        break;
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

function hexToLinearRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return [toLinear(r), toLinear(g), toLinear(b)];
}

export function calculateContrastRatio(fgHex: string, bgHex: string): number {
  const [r1, g1, b1] = hexToLinearRgb(fgHex);
  const [r2, g2, b2] = hexToLinearRgb(bgHex);
  const l1 = 0.2126 * r1 + 0.7152 * g1 + 0.0722 * b1;
  const l2 = 0.2126 * r2 + 0.7152 * g2 + 0.0722 * b2;
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

export const THEME_PALETTES: Record<
  ThemeMode,
  {
    name: string;
    bg: string;
    surface: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    accent: string;
    accentText: string;
    success: string;
    warning: string;
    error: string;
  }
> = {
  dark: {
    name: 'Obsidian Dark',
    bg: '#0B0F19',
    surface: '#111827',
    textPrimary: '#F9FAFB',
    textSecondary: '#CBD5E1',
    textMuted: '#94A3B8',
    accent: '#7C3AED',
    accentText: '#FFFFFF',
    success: '#34D399',
    warning: '#FBBF24',
    error: '#F87171',
  },
  light: {
    name: 'Daylight Ivory',
    bg: '#F8F7FC',
    surface: '#FFFFFF',
    textPrimary: '#0F172A',
    textSecondary: '#334155',
    textMuted: '#475569',
    accent: '#5B21B6',
    accentText: '#FFFFFF',
    success: '#047857',
    warning: '#B45309',
    error: '#B91C1C',
  },
  'high-contrast': {
    name: 'High-Contrast AAA',
    bg: '#000000',
    surface: '#0A0A0A',
    textPrimary: '#FFFFFF',
    textSecondary: '#F3F4F6',
    textMuted: '#E5E7EB',
    accent: '#C4B5FD',
    accentText: '#000000',
    success: '#4ADE80',
    warning: '#FACC15',
    error: '#FCA5A5',
  },
};

export function evaluateContrastAudit(theme: ThemeMode): ContrastCheckItem[] {
  const p = THEME_PALETTES[theme];
  const pairs: Array<{ id: string; label: string; fg: string; bg: string }> = [
    { id: 'primary-on-bg', label: 'Primary Text / Canvas', fg: p.textPrimary, bg: p.bg },
    { id: 'primary-on-surface', label: 'Primary Text / Surface', fg: p.textPrimary, bg: p.surface },
    { id: 'secondary-on-surface', label: 'Secondary Text / Surface', fg: p.textSecondary, bg: p.surface },
    { id: 'muted-on-surface', label: 'Muted Label / Surface', fg: p.textMuted, bg: p.surface },
    { id: 'accent-button', label: 'Accent CTA / Button Text', fg: p.accentText, bg: p.accent },
    { id: 'success-on-surface', label: 'Success Status / Surface', fg: p.success, bg: p.surface },
  ];

  return pairs.map((pair) => {
    const ratio = calculateContrastRatio(pair.fg, pair.bg);
    return {
      id: pair.id,
      label: pair.label,
      foreground: pair.fg,
      background: pair.bg,
      ratio,
      passesAA: ratio >= 4.5,
      passesAAA: ratio >= 7.0,
    };
  });
}

export function generateWPShortcode(
  presetId: PresetId,
  config: Record<string, string | number | boolean>
): WPShortcodeData {
  const attrs: Record<string, string> = { preset: presetId };
  for (const [key, value] of Object.entries(config)) {
    attrs[key] = String(value);
  }
  const attrString = Object.entries(attrs)
    .map(([k, v]) => `${k}="${v}"`)
    .join(' ');
  return {
    shortcode: `[pc_genui_studio ${attrString}]`,
    attributes: attrs,
  };
}

export function applyPromptCommand(prompt: string): PromptMutationResult {
  const lower = prompt.toLowerCase();

  if (lower.includes('afrihost') || lower.includes('saas')) {
    return {
      summary: 'Switched workspace to Afrihost Tiered SaaS Quote preset.',
      presetId: 'afrihost-tiered-saas',
    };
  }
  if (lower.includes('popia') || lower.includes('compliance')) {
    return {
      summary: 'Switched workspace to POPIA Compliance Readiness preset.',
      presetId: 'popia-compliance',
    };
  }
  if (lower.includes('line chart') || lower.includes('line trend')) {
    return {
      summary: 'Updated Revenue Trend chart visualization to line series.',
      chartType: 'line',
    };
  }
  if (lower.includes('bar chart')) {
    return {
      summary: 'Updated Revenue Trend chart visualization to bar series.',
      chartType: 'bar',
    };
  }
  if (lower.includes('high contrast') || lower.includes('aaa')) {
    return {
      summary: 'Activated High-Contrast AAA theme tokens.',
      theme: 'high-contrast',
    };
  }
  if (lower.includes('ivory') || lower.includes('light')) {
    return {
      summary: 'Switched design tokens to Daylight Ivory theme.',
      theme: 'light',
    };
  }
  if (lower.includes('mobile')) {
    return {
      summary: 'Switched live canvas preview to Mobile (390px) viewport.',
      viewport: 'mobile',
    };
  }
  if (lower.includes('support') || lower.includes('sla') || lower.includes('line item')) {
    return {
      summary: 'Added Enterprise SLA Support (R18,500.00) to Quote Generator.',
      appendQuoteRow: {
        item: 'Enterprise SLA Support (12m)',
        qty: 1,
        unitPriceCents: 1850000,
        totalCents: 1850000,
      },
    };
  }

  const termMatch = lower.match(/(\d{2})\s*[- ]?month/);
  const rateMatch = lower.match(/(\d{1,2}(?:\.\d{1,2})?)\s*%/);
  const randMatch = lower.match(/r\s*([\d,]+)/);
  if (termMatch || rateMatch || randMatch) {
    const patch: Partial<CalculatorInput> = {};
    if (termMatch) {
      patch.termMonths = Math.min(60, Math.max(12, parseInt(termMatch[1], 10)));
    }
    if (rateMatch) {
      patch.rateBps = Math.min(1650, Math.max(950, Math.round(parseFloat(rateMatch[1]) * 100)));
    }
    if (randMatch) {
      const rand = parseInt(randMatch[1].replace(/,/g, ''), 10);
      patch.principalCents = Math.min(50000000, Math.max(2500000, rand * 100));
    }
    return {
      summary: `Applied loan parameters (${Object.keys(patch).join(', ')}) to live canvas.`,
      calculatorPatch: patch,
    };
  }

  return {
    summary: 'Applied enterprise 48-month 11.50% solar financing parameters to canvas.',
    calculatorPatch: { principalCents: 32000000, rateBps: 1150, termMonths: 48 },
  };
}

export function generateReactExport(
  preset: PresetConfig,
  input: CalculatorInput,
  rows: QuoteRow[],
  theme: ThemeMode
): string {
  const loan = calculateLoanPayment(input);
  const quote = calculateQuoteTotals(rows);
  return `import React from 'react';

export function PyCentricGenUIPreview() {
  return (
    <section data-theme="${theme}" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <h2>${preset.name}</h2>
      <p>Monthly Installment: ${formatZarCents(loan.monthlyPaymentCents)}</p>
      <p>Total Repayable: ${formatZarCents(loan.totalCostCents)} (${input.termMonths} months @ ${(input.rateBps / 100).toFixed(2)}%)</p>
      <p>Quote Total (incl. 15% VAT): ${formatZarCents(quote.totalCents)} (${rows.length} line items)</p>
    </section>
  );
}
`;
}

export function generateHtmlExport(
  preset: PresetConfig,
  input: CalculatorInput,
  rows: QuoteRow[],
  theme: ThemeMode
): string {
  const loan = calculateLoanPayment(input);
  const quote = calculateQuoteTotals(rows);
  const palette = THEME_PALETTES[theme];
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${preset.name} - PyCentric GenUI Export</title>
  <style>
    body { margin: 0; padding: 24px; background: ${palette.bg}; color: ${palette.textPrimary}; font-family: Inter, system-ui, sans-serif; font-variant-numeric: tabular-nums; }
    .card { max-width: 720px; margin: 0 auto; padding: 24px; background: ${palette.surface}; border: 1px solid #334155; border-radius: 8px; }
    .metric { font-size: 1.5rem; font-weight: 700; color: ${palette.accent}; }
  </style>
</head>
<body>
  <main class="card">
    <h1>${preset.name}</h1>
    <p>${preset.description}</p>
    <p class="metric">${formatZarCents(loan.monthlyPaymentCents)} / month</p>
    <p>Quote Total (incl. 15% VAT): <strong>${formatZarCents(quote.totalCents)}</strong> (${rows.length} items)</p>
  </main>
</body>
</html>
`;
}

export function generateTokensExport(theme: ThemeMode, config: M3EConfig): string {
  const palette = THEME_PALETTES[theme];
  return JSON.stringify(
    {
      $schema: 'https://tr.designtokens.org/format/',
      meta: {
        generator: 'PyCentric GenUI Studio GA 1.0',
        theme: palette.name,
        density: config.density,
        radius: config.radius,
        accent: config.accent,
      },
      color: {
        canvas: { $value: palette.bg, $type: 'color' },
        surface: { $value: palette.surface, $type: 'color' },
        textPrimary: { $value: palette.textPrimary, $type: 'color' },
        textSecondary: { $value: palette.textSecondary, $type: 'color' },
        accent: { $value: palette.accent, $type: 'color' },
        success: { $value: palette.success, $type: 'color' },
        warning: { $value: palette.warning, $type: 'color' },
        error: { $value: palette.error, $type: 'color' },
      },
    },
    null,
    2
  );
}

export const PRESETS: Record<PresetId, PresetConfig> = {
  'sa-sme-solar-loan': {
    id: 'sa-sme-solar-loan',
    name: 'SA SME Solar Financing',
    workspaceTag: 'FINTECH · ZAR',
    description: 'Solar PV financing calculator with integer ZAR cents and Eskom tariff savings.',
    calculatorInput: {
      principalCents: 25000000,
      rateBps: 1250,
      termMonths: 60,
    },
    quoteRows: [
      { item: 'Solar PV Array (10kW Tier-1)', qty: 1, unitPriceCents: 18000000, totalCents: 18000000 },
      { item: 'LiFePO4 Battery Storage (10kWh)', qty: 1, unitPriceCents: 6000000, totalCents: 6000000 },
      { item: 'SANS 10142 Installation & COC', qty: 1, unitPriceCents: 1000000, totalCents: 1000000 },
    ],
    visibleComponentIds: ['kpi-strip', 'loan-calculator', 'quote-table', 'revenue-chart', 'popia-card'],
  },
  'popia-compliance': {
    id: 'popia-compliance',
    name: 'POPIA Compliance Readiness',
    workspaceTag: 'GOVERNANCE · ZA',
    description: 'Statutory POPIA Section 19 assessment and turnkey advisory quote generator.',
    calculatorInput: {
      principalCents: 15000000,
      rateBps: 1100,
      termMonths: 36,
    },
    quoteRows: [
      { item: 'POPIA Gap Analysis & Audit', qty: 1, unitPriceCents: 5000000, totalCents: 5000000 },
      { item: 'Information Officer Registration', qty: 1, unitPriceCents: 3000000, totalCents: 3000000 },
      { item: 'PAIA Section 51 Manual & Policies', qty: 1, unitPriceCents: 4000000, totalCents: 4000000 },
      { item: 'PII Data Mapping & Fernet Review', qty: 1, unitPriceCents: 3000000, totalCents: 3000000 },
    ],
    visibleComponentIds: ['kpi-strip', 'loan-calculator', 'quote-table', 'revenue-chart', 'popia-card'],
  },
  'afrihost-tiered-saas': {
    id: 'afrihost-tiered-saas',
    name: 'Afrihost Tiered SaaS Quote',
    workspaceTag: 'CLOUD · HOSTING',
    description: 'Multi-tier South African cloud hosting and managed SLA quote studio.',
    calculatorInput: {
      principalCents: 42000000,
      rateBps: 1050,
      termMonths: 24,
    },
    quoteRows: [
      { item: 'Tier 1: Essential Cloud Node', qty: 12, unitPriceCents: 29900, totalCents: 358800 },
      { item: 'Tier 2: Business Pro Cluster', qty: 6, unitPriceCents: 79900, totalCents: 479400 },
      { item: 'Tier 3: Enterprise Dedicated', qty: 3, unitPriceCents: 199900, totalCents: 599700 },
      { item: 'Managed Offsite Backups', qty: 21, unitPriceCents: 15000, totalCents: 315000 },
    ],
    visibleComponentIds: ['kpi-strip', 'loan-calculator', 'quote-table', 'revenue-chart', 'popia-card'],
  },
  'blank-workspace': {
    id: 'blank-workspace',
    name: 'Blank Canvas Workspace',
    workspaceTag: 'EMPTY · TEMPLATE',
    description: 'Clean generative canvas ready for prompt-driven UI synthesis or template selection.',
    calculatorInput: {
      principalCents: 25000000,
      rateBps: 1200,
      termMonths: 48,
    },
    quoteRows: [],
    visibleComponentIds: [],
  },
};

export const DEFAULT_PRESET: PresetId = 'sa-sme-solar-loan';
