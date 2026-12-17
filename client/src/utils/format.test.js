import { describe, expect, test } from 'vitest';
import { formatCurrency, formatNumber, formatCompactCurrency } from './format';

describe('formatCurrency', () => {
  test('formats zero as ₹0.00', () => {
    expect(formatCurrency(0)).toBe('₹0.00');
  });

  test('formats decimals with two places', () => {
    expect(formatCurrency(1234.5)).toBe('₹1,234.50');
  });

  test('rounds to two decimal places', () => {
    expect(formatCurrency(1234.567)).toBe('₹1,234.57');
  });

  test('formats large number with Indian grouping', () => {
    expect(formatCurrency(244770)).toBe('₹2,44,770.00');
  });

  test('formats invalid input as zero', () => {
    expect(formatCurrency('abc')).toBe('₹0.00');
    expect(formatCurrency(undefined)).toBe('₹0.00');
  });
});

describe('formatNumber', () => {
  test('formats zero as 0', () => {
    expect(formatNumber(0)).toBe('0');
  });

  test('formats decimals', () => {
    expect(formatNumber(1234.5)).toBe('1,234.5');
  });

  test('keeps up to three decimal places', () => {
    expect(formatNumber(1234.567)).toBe('1,234.567');
  });

  test('formats large number with Indian grouping', () => {
    expect(formatNumber(244770)).toBe('2,44,770');
  });

  test('formats invalid input as zero', () => {
    expect(formatNumber('abc')).toBe('0');
    expect(formatNumber(undefined)).toBe('0');
  });
});

describe('formatCompactCurrency', () => {
  test('formats zero as ₹0', () => {
    expect(formatCompactCurrency(0)).toBe('₹0');
  });

  test('formats decimals with one place', () => {
    expect(formatCompactCurrency(1234.5)).toBe('₹1.2K');
  });

  test('rounds thousands to one decimal place', () => {
    expect(formatCompactCurrency(1234.567)).toBe('₹1.2K');
  });

  test('formats large number with Indian grouping', () => {
    expect(formatCompactCurrency(244770)).toBe('₹2.4L');
  });

  test('formats invalid input as zero', () => {
    expect(formatCompactCurrency('abc')).toBe('₹0');
    expect(formatCompactCurrency(undefined)).toBe('₹0');
  });
});