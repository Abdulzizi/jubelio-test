import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { product, setup } from './helpers.js';

let ctx: Awaited<ReturnType<typeof setup>>;

beforeAll(async () => {
  ctx = await setup();
});
afterAll(() => ctx.close());
beforeEach(() => ctx.reset());

const post = (url: string, payload: unknown) => ctx.app.inject({ method: 'POST', url, payload: payload as object });

describe('products', () => {
  it('creates with stock 0 and rejects duplicates with 409', async () => {
    const res = await post('/products', product('A', 9.99));
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ sku: 'A', price: 9.99, stock: 0, description: null });
    const dup = await post('/products', product('A'));
    expect(dup.statusCode).toBe(409);
    expect(dup.json().error.code).toBe('CONFLICT');
  });

  it('rejects stock and bad sku on create', async () => {
    expect((await post('/products', { ...product('A'), stock: 5 })).statusCode).toBe(400);
    expect((await post('/products', product('bad sku'))).statusCode).toBe(400);
    expect((await post('/products', { ...product('A'), image: 'nope' })).statusCode).toBe(400);
  });

  it('update with sku is 400, valid update works, empty body 400', async () => {
    await post('/products', product('A'));
    const put = (payload: object) => ctx.app.inject({ method: 'PUT', url: '/products/A', payload });
    const bad = await put({ sku: 'B' });
    expect(bad.statusCode).toBe(400);
    expect(bad.json().error.code).toBe('VALIDATION_ERROR');
    expect((await put({})).statusCode).toBe(400);
    const ok = await put({ title: 'New', price: 3, description: null });
    expect(ok.statusCode).toBe(200);
    expect(ok.json()).toMatchObject({ title: 'New', price: 3 });
    expect((await ctx.app.inject({ method: 'PUT', url: '/products/ZZ', payload: { title: 'x' } })).statusCode).toBe(404);
  });

  it('delete cascades adjustments', async () => {
    await post('/products', product('A'));
    await post('/adjustments', { sku: 'A', qty: 4 });
    const res = await ctx.app.inject({ method: 'DELETE', url: '/products/A' });
    expect(res.statusCode).toBe(204);
    const n = await ctx.db.one('SELECT COUNT(*)::int AS n FROM adjustment_transactions');
    expect(n.n).toBe(0);
    expect((await ctx.app.inject({ url: '/products/A' })).statusCode).toBe(404);
  });

  it('lists with pagination', async () => {
    for (const s of ['A', 'B', 'C']) await post('/products', product(s));
    const res = (await ctx.app.inject({ url: '/products?page=2&limit=2' })).json();
    expect(res).toMatchObject({ page: 2, limit: 2, total: 3 });
    expect(res.data).toHaveLength(1);
  });
});
