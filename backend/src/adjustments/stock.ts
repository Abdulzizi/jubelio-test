import { insufficientStock } from '../errors.js';

export function nextStock(current: number, delta: number, sku: string): number {
  const next = current + delta;
  if (next < 0) throw insufficientStock(sku, current, delta);
  return next;
}
