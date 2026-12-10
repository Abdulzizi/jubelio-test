import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { product, setup } from './helpers.js';

let ctx: Awaited<ReturnType<typeof setup>>;

beforeAll(async () => {
  ctx = await setup();
});
afterAll(() => ctx.close());
beforeEach(() => ctx.reset());

const post = (url: string, payload: unknown) => ctx.app.inject({ method: 'POST', url, payload: payload as object });
const adjust = (sku: string, qty: number) => post('/adjustments', { sku, qty });
const stockOf = async (sku: string) => (await ctx.db.one('SELECT stock FROM products WHERE sku = $1', [sku])).stock as number;
const sumOf = async (sku: string) =>
  (await ctx.db.one('SELECT COALESCE(SUM(qty), 0)::int AS s FROM adjustment_transactions WHERE sku = $1', [sku])).s as number;

describe('adjustments', () => {
  it('create returns amount and product_title', async () => {
    await post('/products', product('A', 12.5));
    const res = await adjust('A', 3);
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ sku: 'A', qty: 3, amount: 37.5, product_title: 'Product A' });
    expect(await stockOf('A')).toBe(3);
  });

  it('rejects qty 0, unknown sku', async () => {
    await post('/products', product('A'));
    expect((await adjust('A', 0)).statusCode).toBe(400);
    const missing = await adjust('NOPE', 1);
    expect(missing.statusCode).toBe(404);
    expect(missing.json().error.code).toBe('NOT_FOUND');
  });

  it('two concurrent -5 on stock 5: one wins', async () => {
    await post('/products', product('A'));
    await adjust('A', 5);
    const res = await Promise.all([adjust('A', -5), adjust('A', -5)]);
    expect(res.map((r) => r.statusCode).sort()).toEqual([201, 422]);
    expect(await stockOf('A')).toBe(0);
  });

  it('20 concurrent -1 on stock 10: exactly 10 win', async () => {
    await post('/products', product('A'));
    await adjust('A', 10);
    const res = await Promise.all(Array.from({ length: 20 }, () => adjust('A', -1)));
    expect(res.filter((r) => r.statusCode === 201)).toHaveLength(10);
    expect(res.filter((r) => r.statusCode === 422)).toHaveLength(10);
    expect(await stockOf('A')).toBe(0);
    expect(await sumOf('A')).toBe(0);
  });

  it('deleting a consumed stock-in is 422', async () => {
    await post('/products', product('A'));
    const inn = (await adjust('A', 5)).json();
    await adjust('A', -4);
    const res = await ctx.app.inject({ method: 'DELETE', url: `/adjustments/${inn.id}` });
    expect(res.statusCode).toBe(422);
    expect(await stockOf('A')).toBe(1);
  });

  it('delete restores stock', async () => {
    await post('/products', product('A'));
    await adjust('A', 5);
    const out = (await adjust('A', -2)).json();
    const res = await ctx.app.inject({ method: 'DELETE', url: `/adjustments/${out.id}` });
    expect(res.statusCode).toBe(204);
    expect(await stockOf('A')).toBe(5);
  });

  it('update qty that goes negative is 422, valid update adjusts stock', async () => {
    await post('/products', product('A'));
    await adjust('A', 5);
    const out = (await adjust('A', -2)).json();
    const bad = await ctx.app.inject({ method: 'PUT', url: `/adjustments/${out.id}`, payload: { qty: -9 } });
    expect(bad.statusCode).toBe(422);
    expect(await stockOf('A')).toBe(3);
    const ok = await ctx.app.inject({ method: 'PUT', url: `/adjustments/${out.id}`, payload: { qty: -5 } });
    expect(ok.statusCode).toBe(200);
    expect(await stockOf('A')).toBe(0);
    expect(await sumOf('A')).toBe(0);
  });

  it('moves adjustment between SKUs', async () => {
    await post('/products', product('A'));
    await post('/products', product('B'));
    const a = (await adjust('A', 5)).json();
    const res = await ctx.app.inject({ method: 'PUT', url: `/adjustments/${a.id}`, payload: { sku: 'B' } });
    expect(res.statusCode).toBe(200);
    expect(res.json().sku).toBe('B');
    expect(await stockOf('A')).toBe(0);
    expect(await stockOf('B')).toBe(5);
  });

  it('move that would drain source below zero is 422', async () => {
    await post('/products', product('A'));
    await post('/products', product('B'));
    const a = (await adjust('A', 5)).json();
    await adjust('A', -3);
    const res = await ctx.app.inject({ method: 'PUT', url: `/adjustments/${a.id}`, payload: { sku: 'B' } });
    expect(res.statusCode).toBe(422);
    expect(await stockOf('A')).toBe(2);
    expect(await stockOf('B')).toBe(0);
  });

  it('get, list pagination, 404', async () => {
    await post('/products', product('A'));
    for (let i = 0; i < 3; i++) await adjust('A', 1);
    const list = (await ctx.app.inject({ url: '/adjustments?page=1&limit=2' })).json();
    expect(list).toMatchObject({ page: 1, limit: 2, total: 3 });
    expect(list.data.map((d: { id: number }) => d.id)).toEqual([3, 2]);
    expect((await ctx.app.inject({ url: '/adjustments/999' })).statusCode).toBe(404);
    expect((await ctx.app.inject({ url: '/adjustments?limit=101' })).statusCode).toBe(400);
  });
});
