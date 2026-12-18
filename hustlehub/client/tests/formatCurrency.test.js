import { describe, expect, it } from 'vitest';
import { formatCurrency } from '../src/formatCurrency';

describe('formatCurrency', () => {
  it('formats rand amounts with spaces for thousands and a decimal point', () => {
    expect(formatCurrency(1234567.8)).toBe('R 1 234 567.80');
  });

  it('formats zero and negative amounts consistently', () => {
    expect(formatCurrency(0)).toBe('R 0.00');
    expect(formatCurrency(-1250.5)).toBe('R -1 250.50');
  });
});
