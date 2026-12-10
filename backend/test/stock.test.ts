import { describe, expect, it } from 'vitest';
import { nextStock } from '../src/adjustments/stock.js';
import { AppError } from '../src/errors.js';

describe('nextStock', () => {
  it('adds and subtracts', () => {
    expect(nextStock(5, 3, 'A')).toBe(8);
    expect(nextStock(5, -5, 'A')).toBe(0);
  });

  it('throws INSUFFICIENT_STOCK below zero', () => {
    try {
      nextStock(3, -5, 'ABC-1');
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(AppError);
      const err = e as AppError;
      expect(err.statusCode).toBe(422);
      expect(err.code).toBe('INSUFFICIENT_STOCK');
      expect(err.message).toBe('Insufficient stock for SKU ABC-1: current stock 3, change -5 would result in -2');
    }
  });
});
