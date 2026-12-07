export type ThemeMode = 'light' | 'dark' | 'high-contrast' | 'auto';

export interface M3EConfig {
  theme: ThemeMode;
  specUrl: string;
  streaming: boolean;
  offline: boolean;
  calmMode: boolean;
}

export interface M3ETokens {
  colors: Record<string, string>;
  spacing: Record<string, string>;
  radius: Record<string, string>;
  font: Record<string, string>;
}

export type ComponentType = 'calculator' | 'quote-table' | 'chart' | 'kpi-card';

export type LayoutType = 'card' | 'full' | 'sidebar';

export interface JsonSchema {
  type: 'object';
  properties: Record<string, JsonSchemaProperty>;
  required?: string[];
  additionalProperties?: boolean;
}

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

export interface M3EComponent {
  id: string;
  type: ComponentType;
  schema: JsonSchema;
  layout: LayoutType;
  title?: string;
  description?: string;
}

export interface M3ESpec {
  version: number;
  components: M3EComponent[];
  tokens: M3ETokens;
}

export interface M3EChunk {
  componentId: string;
  delta: Partial<ComponentState>;
  done: boolean;
}

export interface ComponentState {
  values: Record<string, unknown>;
  errors: Record<string, string>;
  dirty: boolean;
  submitting: boolean;
}

export interface QuoteRow {
  item: string;
  qty: number;
  unitPriceCents: number;
  totalCents: number;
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
  type: 'bar' | 'line' | 'pie';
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

export type M3EComponentData = QuoteTableData | CalculatorOutput | ChartData | KPICardData;

export interface StreamingMessage {
  type: 'spec' | 'chunk' | 'complete' | 'error';
  payload: M3ESpec | M3EChunk | null;
  error?: string;
}

export interface PersistencePort {
  saveState(key: string, value: Uint8Array): Promise<void>;
  loadState(key: string): Promise<Uint8Array | null>;
  deleteState(key: string): Promise<void>;
}

export interface StreamingPort {
  openStream(specUrl: string): ReadableStream<M3EChunk>;
}

export interface AIEnhancementPort {
  enhance(spec: M3ESpec, context: UserContext): Promise<EnhancedSpec>;
}

export interface UserContext {
  userId: string;
  preferences: Record<string, unknown>;
  history: string[];
}

export interface EnhancedSpec extends M3ESpec {
  enhancements: Record<string, unknown>;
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
  const absCents = Math.abs(cents);
  const rand = Math.floor(absCents / ZAR_CENTS_PRECISION);
  const centsPart = absCents % ZAR_CENTS_PRECISION;
  return `${sign}R${rand.toLocaleString()}.${centsPart.toString().padStart(2, '0')}`;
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
  const monthlyRate = rateBps / 10000 / 12;
  let monthlyPaymentCents: number;
  
  if (monthlyRate === 0) {
    monthlyPaymentCents = Math.round(principalCents / termMonths);
  } else {
    monthlyPaymentCents = Math.round(
      (principalCents * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -termMonths))
    );
  }
  
  const totalPaidCents = monthlyPaymentCents * termMonths;
  const totalInterestCents = totalPaidCents - principalCents;
  return {
    monthlyPaymentCents,
    totalInterestCents,
    totalCostCents: totalPaidCents,
  };
}

// New types for the executive redesign
export type PresetId = 'sa-sme-solar-loan' | 'popia-compliance' | 'afrihost-tiered-saas';

export interface PresetConfig {
  id: PresetId;
  name: string;
  description: string;
  calculatorInput: CalculatorInput;
  quoteRows: QuoteRow[];
  kpiOverrides?: Partial<ExecutiveKPIData>;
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

export interface ComponentTreeNode {
  id: string;
  type: ComponentType;
  title: string;
  children: ComponentTreeNode[];
}

export interface WPShortcodeData {
  shortcode: string;
  attributes: Record<string, string>;
}

export interface POPIAConsentSummary {
  consentGiven: boolean;
  consentDate: string | null;
  purpose: string;
  dataCategories: string[];
  retentionPeriod: string;
  thirdPartySharing: boolean;
}

export function calculateAmortizationSchedule(input: CalculatorInput): AmortizationSchedule {
  const { principalCents, rateBps, termMonths } = input;
  const monthlyRate = rateBps / 10000 / 12;
  let monthlyPaymentCents: number;
  
  if (monthlyRate === 0) {
    monthlyPaymentCents = Math.round(principalCents / termMonths);
  } else {
    monthlyPaymentCents = Math.round(
      (principalCents * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -termMonths))
    );
  }
  
  const rows: AmortizationRow[] = [];
  let balanceCents = principalCents;
  let totalPrincipalCents = 0;
  let totalInterestCents = 0;
  
  for (let month = 1; month <= termMonths; month++) {
    const interestCents = Math.round(balanceCents * monthlyRate);
    const principalCents = monthlyPaymentCents - interestCents;
    const closingBalanceCents = balanceCents - principalCents;
    
    rows.push({
      month,
      openingBalanceCents: balanceCents,
      principalCents,
      interestCents,
      closingBalanceCents: Math.max(0, closingBalanceCents),
      status: month === termMonths ? 'completed' : 'current',
    });
    
    totalPrincipalCents += principalCents;
    totalInterestCents += interestCents;
    balanceCents = Math.max(0, closingBalanceCents);
  }
  
  return {
    rows,
    totalPrincipalCents,
    totalInterestCents,
  };
}

export function calculateEffectiveApr(principalCents: number, rateBps: number, termMonths: number): number {
  const payment = calculateLoanPayment({ principalCents, rateBps, termMonths });
  const totalPaid = payment.totalCostCents;
  const totalInterest = payment.totalInterestCents;
  const years = termMonths / 12;
  const aprBps = Math.round((totalInterest / principalCents) / years * 10000);
  return aprBps;
}

export function calculateEskomSavings5Year(monthlyInstallmentCents: number): number {
  const annualEscalation = 0.12;
  let savingsCents = 0;
  let monthlySolarCostCents = monthlyInstallmentCents;
  
  for (let year = 0; year < 5; year++) {
    const annualSavings = monthlySolarCostCents * 12;
    savingsCents += annualSavings;
    monthlySolarCostCents = Math.round(monthlySolarCostCents * (1 + annualEscalation));
  }
  
  return savingsCents;
}

export function validateSchema(schema: JsonSchema, data: unknown): SchemaValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  if (typeof data !== 'object' || data === null) {
    errors.push('Data must be an object');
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
          if (prop.maxLength && value.length > prop.maxLength) {
            errors.push(`Field '${key}' must be at most ${prop.maxLength} characters`);
          }
          if (prop.enum && !prop.enum.includes(value)) {
            errors.push(`Field '${key}' must be one of: ${prop.enum.join(', ')}`);
          }
        }
        break;
      case 'number':
        if (typeof value !== 'number') {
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
        } else if (prop.items) {
          value.forEach((item, idx) => {
            const result = validateSchema({ type: 'object', properties: { item: prop.items! }, required: [] }, { item });
            result.errors.forEach(e => errors.push(`Field '${key}[${idx}]': ${e}`));
          });
        }
        break;
      case 'object':
        if (typeof value !== 'object' || value === null || Array.isArray(value)) {
          errors.push(`Field '${key}' must be an object`);
        } else if (prop.properties) {
          const nestedResult = validateSchema({ type: 'object', properties: prop.properties, required: prop.required }, value);
          nestedResult.errors.forEach(e => errors.push(`Field '${key}': ${e}`));
          nestedResult.warnings.forEach(w => warnings.push(`Field '${key}': ${w}`));
        }
        break;
    }
  }
  
  return { valid: errors.length === 0, errors, warnings };
}

export function generateWPShortcode(presetId: PresetId, config: Record<string, unknown>): WPShortcodeData {
  const attrs: Record<string, string> = { preset: presetId };
  for (const [key, value] of Object.entries(config)) {
    attrs[key] = String(value);
  }
  const attrString = Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ');
  return {
    shortcode: `[pc_genui ${attrString}]`,
    attributes: attrs,
  };
}

export const PRESETS: Record<PresetId, PresetConfig> = {
  'sa-sme-solar-loan': {
    id: 'sa-sme-solar-loan',
    name: 'SA SME Solar Loan Calculator',
    description: 'Solar financing for South African SMEs with Eskom savings projection',
    calculatorInput: {
      principalCents: 25000000,
      rateBps: 1250,
      termMonths: 60,
    },
    quoteRows: [
      { item: 'Solar PV System (10kW)', qty: 1, unitPriceCents: 18000000, totalCents: 18000000 },
      { item: 'Battery Storage (10kWh)', qty: 1, unitPriceCents: 6000000, totalCents: 6000000 },
      { item: 'Installation & COC', qty: 1, unitPriceCents: 1000000, totalCents: 1000000 },
    ],
  },
  'popia-compliance': {
    id: 'popia-compliance',
    name: 'POPIA Compliance Readiness',
    description: 'Data protection assessment and compliance scoring for South African organisations',
    calculatorInput: {
      principalCents: 15000000,
      rateBps: 1100,
      termMonths: 36,
    },
    quoteRows: [
      { item: 'POPIA Gap Analysis', qty: 1, unitPriceCents: 5000000, totalCents: 5000000 },
      { item: 'DPO Appointment & Training', qty: 1, unitPriceCents: 3000000, totalCents: 3000000 },
      { item: 'Policy Framework Development', qty: 1, unitPriceCents: 4000000, totalCents: 4000000 },
      { item: 'Data Mapping Exercise', qty: 1, unitPriceCents: 3000000, totalCents: 3000000 },
    ],
  },
  'afrihost-tiered-saas': {
    id: 'afrihost-tiered-saas',
    name: 'Afrihost Tiered SaaS Quote',
    description: 'Tiered hosting and SaaS pricing for Afrihost partner programme',
    calculatorInput: {
      principalCents: 50000000,
      rateBps: 1050,
      termMonths: 24,
    },
    quoteRows: [
      { item: 'Tier 1: Essential Hosting', qty: 12, unitPriceCents: 29900, totalCents: 358800 },
      { item: 'Tier 2: Business Pro', qty: 6, unitPriceCents: 79900, totalCents: 479400 },
      { item: 'Tier 3: Enterprise Cloud', qty: 3, unitPriceCents: 199900, totalCents: 599700 },
      { item: 'Managed Backup Add-on', qty: 21, unitPriceCents: 15000, totalCents: 315000 },
      { item: 'SSL Certificate Bundle', qty: 21, unitPriceCents: 8900, totalCents: 186900 },
    ],
  },
};

export const DEFAULT_PRESET: PresetId = 'sa-sme-solar-loan';