import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FetchFn } from '../src/products/import.js';
import { setup } from './helpers.js';

const items = Array.from({ length: 120 }, (_, i) => ({
  sku: `SKU-${i}`,
  title: `T${i}`,
  price: 5 + i,
  description: `D${i}`,
  thumbnail: `https://img.example.com/${i}.png`,
  stock: i % 3 === 0 ? 0 : i,
}));

const stub: FetchFn = async (input) => {
  const u = new URL(String(input));
  const skip = Number(u.searchParams.get('skip'));
  const limit = Number(u.searchParams.get('limit'));
  return Response.json({ products: items.slice(skip, skip + limit), total: items.length, skip, limit });
};

let ctx: Awaited<ReturnType<typeof setup>>;
let failing = false;

beforeAll(async () => {
  ctx = await setup({ fetch: (...a) => (failing ? Promise.reject(new Error('down')) : stub(...a)) });
});
afterAll(() => ctx.close());
beforeEach(async () => {
  failing = false;
  await ctx.reset();
});

const run = () => ctx.app.inject({ method: 'POST', url: '/products/import' });

describe('import', () => {
  it('inserts once, second run inserts 0, stock equals adjustment sum', async () => {
    const first = await run();
    expect(first.statusCode).toBe(200);
    expect(first.json()).toEqual({ fetched: 120, inserted: 120, skipped: 0 });
    const second = await run();
    expect(second.json()).toEqual({ fetched: 120, inserted: 0, skipped: 120 });
    const count = await ctx.db.one('SELECT COUNT(*)::int AS n FROM products');
    expect(count.n).toBe(120);
    const mismatch = await ctx.db.one(
      `SELECT COUNT(*)::int AS n FROM products p
       WHERE p.stock <> COALESCE((SELECT SUM(qty) FROM adjustment_transactions a WHERE a.sku = p.sku), 0)`,
    );
    expect(mismatch.n).toBe(0);
    const adj = await ctx.db.one('SELECT COUNT(*)::int AS n FROM adjustment_transactions');
    expect(adj.n).toBe(80);
  });

  it('upstream failure is 502 UPSTREAM_ERROR', async () => {
    failing = true;
    const res = await run();
    expect(res.statusCode).toBe(502);
    expect(res.json().error.code).toBe('UPSTREAM_ERROR');
  });
});
