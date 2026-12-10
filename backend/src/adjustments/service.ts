import type { Db, Q } from '../db/index.js';
import { conflict, notFound } from '../errors.js';
import { paged, type PageQuery } from '../pagination.js';
import * as repo from './repository.js';
import type { CreateAdjustment, UpdateAdjustment } from './schemas.js';
import { nextStock } from './stock.js';

const adjustmentMissing = (id: number) => notFound(`Adjustment ${id} not found`);

export const listAdjustments = (db: Db, q: PageQuery) =>
  db.task(async (t) => paged(await repo.list(t, q.limit, (q.page - 1) * q.limit), q, await repo.count(t)));

export const getAdjustment = async (db: Db, id: number) => {
  const a = await repo.get(db, id);
  if (!a) throw adjustmentMissing(id);
  return a;
};

async function lockedStocks(t: Q, skus: string[]) {
  const rows = await repo.lockProducts(t, [...new Set(skus)].sort());
  return new Map(rows.map((r) => [r.sku, r.stock]));
}

async function recheck(t: Q, id: number, first: repo.AdjustmentRow) {
  const now = await repo.lockRow(t, id);
  if (!now) throw adjustmentMissing(id);
  if (now.sku !== first.sku || now.qty !== first.qty) throw conflict('Adjustment was modified concurrently, please retry');
  return now;
}

export const createAdjustment = (db: Db, body: CreateAdjustment) =>
  db.tx(async (t) => {
    const stock = (await lockedStocks(t, [body.sku])).get(body.sku);
    if (stock === undefined) throw notFound(`Product ${body.sku} not found`);
    const next = nextStock(stock, body.qty, body.sku);
    const id = await repo.insert(t, body);
    await repo.setStock(t, body.sku, next);
    return (await repo.get(t, id))!;
  });

export const updateAdjustment = (db: Db, id: number, body: UpdateAdjustment) =>
  db.tx(async (t) => {
    const first = await repo.getRow(t, id);
    if (!first) throw adjustmentMissing(id);
    const sku = body.sku ?? first.sku;
    const qty = body.qty ?? first.qty;
    const stocks = await lockedStocks(t, [first.sku, sku]);
    const newStock = stocks.get(sku);
    if (newStock === undefined) throw notFound(`Product ${sku} not found`);
    await recheck(t, id, first);
    const oldStock = stocks.get(first.sku);
    if (oldStock === undefined) throw adjustmentMissing(id);
    if (sku === first.sku) {
      await repo.setStock(t, sku, nextStock(newStock, qty - first.qty, sku));
    } else {
      const reduced = nextStock(oldStock, -first.qty, first.sku);
      const increased = nextStock(newStock, qty, sku);
      await repo.setStock(t, first.sku, reduced);
      await repo.setStock(t, sku, increased);
    }
    await repo.updateRow(t, id, sku, qty);
    return (await repo.get(t, id))!;
  });

export const deleteAdjustment = (db: Db, id: number) =>
  db.tx(async (t) => {
    const first = await repo.getRow(t, id);
    if (!first) throw adjustmentMissing(id);
    const stock = (await lockedStocks(t, [first.sku])).get(first.sku);
    if (stock === undefined) throw adjustmentMissing(id);
    await recheck(t, id, first);
    const next = nextStock(stock, -first.qty, first.sku);
    await repo.remove(t, id);
    await repo.setStock(t, first.sku, next);
  });
