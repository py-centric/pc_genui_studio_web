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