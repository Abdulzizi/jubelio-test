import type { Db } from '../db/index.js';
import { pgp } from '../db/index.js';
import { AppError } from '../errors.js';

interface Dummy {
  sku: string;
  title: string;
  price: number;
  description?: string;
  thumbnail: string;
  stock: number;
}

export type FetchFn = typeof fetch;

const PAGE = 50;
const url = (skip: number) =>
  `https://dummyjson.com/products?limit=${PAGE}&skip=${skip}&select=sku,title,price,description,thumbnail,stock`;

const upstream = (cause?: unknown) =>
  new AppError(502, 'UPSTREAM_ERROR', 'Failed to fetch products from DummyJSON', cause instanceof Error ? cause.message : undefined);

async function fetchPage(fetchFn: FetchFn, skip: number): Promise<{ products: Dummy[]; total: number }> {
  try {
    const res = await fetchFn(url(skip));
    if (!res.ok) throw new Error(`DummyJSON responded ${res.status}`);
    return (await res.json()) as { products: Dummy[]; total: number };
  } catch (e) {
    throw upstream(e);
  }
}

const productCols = new pgp.helpers.ColumnSet(['sku', 'title', 'image', 'price', 'description', 'stock'], {
  table: 'products',
});
const adjustmentCols = new pgp.helpers.ColumnSet(['sku', 'qty'], { table: 'adjustment_transactions' });

export async function importProducts(db: Db, fetchFn: FetchFn = fetch) {
  let fetched = 0;
  let inserted = 0;
  let skip = 0;
  let total = Infinity;
  while (skip < total) {
    const page = await fetchPage(fetchFn, skip);
    total = page.total;
    if (page.products.length === 0) break;
    const seen = new Set<string>();
    const items = page.products.filter((p) => !seen.has(p.sku) && seen.add(p.sku));
    fetched += page.products.length;
    skip += PAGE;
    inserted += await db.tx(async (t) => {
      const rows = items.map((p) => ({
        sku: p.sku,
        title: p.title,
        image: p.thumbnail,
        price: p.price,
        description: p.description ?? null,
        stock: Math.max(0, p.stock),
      }));
      const created = await t.any<{ sku: string; qty: number }>(
        `${pgp.helpers.insert(rows, productCols)} ON CONFLICT (sku) DO NOTHING RETURNING sku, stock AS qty`,
      );
      const stocked = created.filter((c) => c.qty > 0);
      if (stocked.length) await t.none(pgp.helpers.insert(stocked, adjustmentCols));
      return created.length;
    });
  }
  return { fetched, inserted, skipped: fetched - inserted };
}
