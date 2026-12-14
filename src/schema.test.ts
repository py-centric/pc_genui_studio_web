import { describe, it, expect } from 'bun:test';
import {
  toZarCents,
  fromZarCents,
  formatZarCents,
  calculateQuoteTotals,
  calculateLoanPayment,
  calculateAmortizationSchedule,
  calculateEffectiveApr,
  calculateEskomSavings5Year,
  validateSchema,
  calculateContrastRatio,
  evaluateContrastAudit,
  applyPromptCommand,
  generateReactExport,
  generateHtmlExport,
  generateTokensExport,
  generateWPShortcode,
  PRESETS,
  type QuoteRow,
  type CalculatorInput,
  type M3EConfig,
} from './schema';

describe('ZAR Cents Utilities', () => {
  it('converts rand to cents and back accurately', () => {
    expect(toZarCents(100)).toBe(10000);
    expect(toZarCents(99.99)).toBe(9999);
    expect(fromZarCents(150)).toBe(1.5);
    expect(formatZarCents(1234567)).toBe('R12,345.67');
    expect(formatZarCents(-5000)).toBe('-R50.00');
  });
});

describe('Quote Table & Loan Math', () => {
  it('calculates 15% VAT quote totals in integer cents', () => {
    const rows: QuoteRow[] = [
      { item: 'Product A', qty: 2, unitPriceCents: 5000, totalCents: 10000 },
      { item: 'Product B', qty: 1, unitPriceCents: 15000, totalCents: 15000 },
    ];
    const result = calculateQuoteTotals(rows);
    expect(result.subtotalCents).toBe(25000);
    expect(result.taxCents).toBe(3750);
    expect(result.totalCents).toBe(28750);
    expect(result.currency).toBe('ZAR');
  });

  it('calculates loan payment, amortization, APR, and Eskom savings', () => {
    const input: CalculatorInput = {
      principalCents: 25000000,
      rateBps: 1250,
      termMonths: 60,
    };
    const payment = calculateLoanPayment(input);
    expect(payment.monthlyPaymentCents).toBeGreaterThan(0);
    expect(payment.totalCostCents).toBe(payment.monthlyPaymentCents * 60);

    const schedule = calculateAmortizationSchedule(input);
    expect(schedule.rows).toHaveLength(60);
    expect(schedule.rows[59].status).toBe('completed');

    expect(calculateEffectiveApr(25000000, 1250, 60)).toBeGreaterThan(0);
    expect(calculateEskomSavings5Year(payment.monthlyPaymentCents)).toBeGreaterThan(
      payment.monthlyPaymentCents * 60
    );
  });

  it('handles zero interest rate loans', () => {
    const payment = calculateLoanPayment({
      principalCents: 120000,
      rateBps: 0,
      termMonths: 12,
    });
    expect(payment.monthlyPaymentCents).toBe(10000);
    expect(payment.totalInterestCents).toBe(0);
  });
});

describe('Schema Validation & Contrast Audit', () => {
  it('validates valid and invalid payloads', () => {
    const schema = {
      type: 'object' as const,
      properties: {
        version: { type: 'number' as const, minimum: 1 },
        name: { type: 'string' as const, minLength: 2 },
      },
      required: ['version', 'name'],
    };
    expect(validateSchema(schema, { version: 1, name: 'Studio' }).valid).toBe(true);
    expect(validateSchema(schema, { version: 0 }).valid).toBe(false);
  });

  it('computes WCAG 2.2 AA/AAA contrast ratios across all enterprise themes', () => {
    expect(calculateContrastRatio('#FFFFFF', '#000000')).toBe(21);
    for (const theme of ['dark', 'light', 'high-contrast'] as const) {
      const checks = evaluateContrastAudit(theme);
      expect(checks.length).toBeGreaterThanOrEqual(6);
      expect(checks.every((c) => c.passesAA)).toBe(true);
    }
    const hcChecks = evaluateContrastAudit('high-contrast');
    expect(hcChecks.every((c) => c.passesAAA)).toBe(true);
  });
});

describe('Prompt Interpreter & Export Generators', () => {
  it('interprets enterprise prompt commands deterministically', () => {
    const saas = applyPromptCommand('Switch to Afrihost SaaS quote');
    expect(saas.presetId).toBe('afrihost-tiered-saas');

    const loan = applyPromptCommand('Set 48-month 11.5% R350,000 solar loan');
    expect(loan.calculatorPatch?.termMonths).toBe(48);
    expect(loan.calculatorPatch?.rateBps).toBe(1150);
    expect(loan.calculatorPatch?.principalCents).toBe(35000000);

    const chart = applyPromptCommand('Switch chart to line trend');
    expect(chart.chartType).toBe('line');
  });

  it('generates React, HTML, JSON Tokens, and WordPress shortcode exports', () => {
    const preset = PRESETS['sa-sme-solar-loan'];
    const config: M3EConfig = {
      theme: 'dark',
      specUrl: '',
      streaming: true,
      offline: true,
      density: 'standard',
      radius: 'standard',
      accent: 'violet',
      autoSave: true,
    };

    const reactCode = generateReactExport(preset, preset.calculatorInput, preset.quoteRows, 'dark');
    expect(reactCode).toContain('PyCentricGenUIPreview');

    const htmlCode = generateHtmlExport(preset, preset.calculatorInput, preset.quoteRows, 'light');
    expect(htmlCode).toContain('<!DOCTYPE html>');

    const tokensJson = generateTokensExport('dark', config);
    expect(JSON.parse(tokensJson).color.accent.$value).toBe('#7C3AED');

    const wp = generateWPShortcode('sa-sme-solar-loan', { theme: 'dark', term: 60 });
    expect(wp.shortcode).toContain('[pc_genui_studio');
    expect(wp.shortcode).not.toContain('calm');
  });
});
