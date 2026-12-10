import type { Q } from '../db/index.js';
import type { CreateAdjustment } from './schemas.js';

export interface Adjustment {
  id: number;
  sku: string;
  qty: number;
  amount: number;
  product_title: string;
  created_at: Date;
}

export interface AdjustmentRow {
  id: number;
  sku: string;
  qty: number;
}

export interface StockRow {
  sku: string;
  stock: number;
}

const select = `
  SELECT a.id, a.sku, a.qty, ROUND(p.price * a.qty, 2) AS amount, p.title AS product_title, a.created_at
  FROM adjustment_transactions a
  JOIN products p ON p.sku = a.sku`;

export const list = (db: Q, limit: number, offset: number) =>
  db.any<Adjustment>(`${select} ORDER BY a.id DESC LIMIT $1 OFFSET $2`, [limit, offset]);

export const count = (db: Q) => db.one<{ n: number }>('SELECT COUNT(*) AS n FROM adjustment_transactions').then((r) => r.n);

export const get = (db: Q, id: number) => db.oneOrNone<Adjustment>(`${select} WHERE a.id = $1`, [id]);

export const getRow = (db: Q, id: number) =>
  db.oneOrNone<AdjustmentRow>('SELECT id, sku, qty FROM adjustment_transactions WHERE id = $1', [id]);

export const lockRow = (db: Q, id: number) =>
  db.oneOrNone<AdjustmentRow>('SELECT id, sku, qty FROM adjustment_transactions WHERE id = $1 FOR UPDATE', [id]);

export const lockProducts = (db: Q, skus: string[]) =>
  db.any<StockRow>('SELECT sku, stock FROM products WHERE sku IN ($1:csv) ORDER BY sku FOR UPDATE', [skus]);

export const setStock = (db: Q, sku: string, stock: number) => db.none('UPDATE products SET stock = $2 WHERE sku = $1', [sku, stock]);

export const insert = (db: Q, a: CreateAdjustment) =>
  db.one<{ id: number }>('INSERT INTO adjustment_transactions (sku, qty) VALUES ($1, $2) RETURNING id', [a.sku, a.qty]).then((r) => r.id);

export const updateRow = (db: Q, id: number, sku: string, qty: number) =>
  db.none('UPDATE adjustment_transactions SET sku = $2, qty = $3 WHERE id = $1', [id, sku, qty]);

export const remove = (db: Q, id: number) => db.none('DELETE FROM adjustment_transactions WHERE id = $1', [id]);
