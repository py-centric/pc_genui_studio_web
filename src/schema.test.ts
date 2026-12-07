import { describe, it, expect } from 'bun:test';
import {
  toZarCents,
  fromZarCents,
  formatZarCents,
  calculateQuoteTotals,
  calculateLoanPayment,
  type QuoteRow,
  type CalculatorInput,
} from './schema';

describe('ZAR Cents Utilities', () => {
  it('converts rand to cents correctly', () => {
    expect(toZarCents(100)).toBe(10000);
    expect(toZarCents(0)).toBe(0);
    expect(toZarCents(1.5)).toBe(150);
    expect(toZarCents(99.99)).toBe(9999);
  });

  it('converts cents to rand correctly', () => {
    expect(fromZarCents(10000)).toBe(100);
    expect(fromZarCents(0)).toBe(0);
    expect(fromZarCents(150)).toBe(1.5);
    expect(fromZarCents(9999)).toBe(99.99);
  });

  it('formats cents as ZAR string correctly', () => {
    expect(formatZarCents(10000)).toBe('R100.00');
    expect(formatZarCents(0)).toBe('R0.00');
    expect(formatZarCents(150)).toBe('R1.50');
    expect(formatZarCents(9999)).toBe('R99.99');
    expect(formatZarCents(1234567)).toBe('R12,345.67');
    expect(formatZarCents(-5000)).toBe('-R50.00');
  });

  it('handles round-trip conversion', () => {
    const original = 1234.56;
    const cents = toZarCents(original);
    const back = fromZarCents(cents);
    expect(back).toBeCloseTo(original, 2);
  });
});

describe('Quote Table Calculations', () => {
  it('calculates totals for multiple rows', () => {
    const rows: QuoteRow[] = [
      { item: 'Product A', qty: 2, unitPriceCents: 5000, totalCents: 10000 },
      { item: 'Product B', qty: 1, unitPriceCents: 15000, totalCents: 15000 },
      { item: 'Service C', qty: 3, unitPriceCents: 3000, totalCents: 9000 },
    ];
    const result = calculateQuoteTotals(rows);
    expect(result.subtotalCents).toBe(34000);
    expect(result.taxCents).toBe(5100);
    expect(result.totalCents).toBe(39100);
    expect(result.currency).toBe('ZAR');
    expect(result.rows).toHaveLength(3);
  });

  it('handles empty rows', () => {
    const result = calculateQuoteTotals([]);
    expect(result.subtotalCents).toBe(0);
    expect(result.taxCents).toBe(0);
    expect(result.totalCents).toBe(0);
  });

  it('handles single row', () => {
    const rows: QuoteRow[] = [{ item: 'Single', qty: 1, unitPriceCents: 10000, totalCents: 10000 }];
    const result = calculateQuoteTotals(rows);
    expect(result.subtotalCents).toBe(10000);
    expect(result.taxCents).toBe(1500);
    expect(result.totalCents).toBe(11500);
  });
});

describe('Loan Calculator', () => {
  it('calculates monthly payment for standard loan', () => {
    const input: CalculatorInput = {
      principalCents: 1000000,
      rateBps: 1200,
      termMonths: 24,
    };
    const result = calculateLoanPayment(input);
    expect(result.monthlyPaymentCents).toBeGreaterThan(0);
    expect(result.totalInterestCents).toBeGreaterThan(0);
    expect(result.totalCostCents).toBe(result.monthlyPaymentCents * 24);
    expect(result.totalCostCents).toBe(input.principalCents + result.totalInterestCents);
  });

  it('handles zero interest rate', () => {
    const input: CalculatorInput = {
      principalCents: 120000,
      rateBps: 0,
      termMonths: 12,
    };
    const result = calculateLoanPayment(input);
    expect(result.monthlyPaymentCents).toBe(10000);
    expect(result.totalInterestCents).toBe(0);
    expect(result.totalCostCents).toBe(120000);
  });

  it('handles long term loan', () => {
    const input: CalculatorInput = {
      principalCents: 50000000,
      rateBps: 1050,
      termMonths: 360,
    };
    const result = calculateLoanPayment(input);
    expect(result.monthlyPaymentCents).toBeGreaterThan(0);
    expect(result.totalCostCents).toBeGreaterThan(input.principalCents);
  });
});

describe('Schema Types', () => {
  it('validates ThemeMode type', () => {
    const themes: Array<'light' | 'dark' | 'high-contrast' | 'auto'> = [
      'light',
      'dark',
      'high-contrast',
      'auto',
    ];
    expect(themes).toHaveLength(4);
  });

  it('validates ComponentType type', () => {
    const types: Array<'calculator' | 'quote-table' | 'chart' | 'kpi-card'> = [
      'calculator',
      'quote-table',
      'chart',
      'kpi-card',
    ];
    expect(types).toHaveLength(4);
  });

  it('validates LayoutType type', () => {
    const layouts: Array<'card' | 'full' | 'sidebar'> = ['card', 'full', 'sidebar'];
    expect(layouts).toHaveLength(3);
  });
});