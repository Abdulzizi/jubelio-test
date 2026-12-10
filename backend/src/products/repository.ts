import { pgp, type Q } from '../db/index.js';
import type { CreateProduct, UpdateProduct } from './schemas.js';

const cols = 'sku, title, image, price, description, stock, created_at';

export interface Product {
  sku: string;
  title: string;
  image: string;
  price: number;
  description: string | null;
  stock: number;
  created_at: Date;
}

export const list = (db: Q, limit: number, offset: number) =>
  db.any<Product>(`SELECT ${cols} FROM products ORDER BY created_at DESC, sku LIMIT $1 OFFSET $2`, [limit, offset]);

export const count = (db: Q) => db.one<{ n: number }>('SELECT COUNT(*) AS n FROM products').then((r) => r.n);

export const get = (db: Q, sku: string) => db.oneOrNone<Product>(`SELECT ${cols} FROM products WHERE sku = $1`, [sku]);

export const insert = (db: Q, p: CreateProduct) =>
  db.one<Product>(
    `INSERT INTO products (sku, title, image, price, description) VALUES ($1, $2, $3, $4, $5) RETURNING ${cols}`,
    [p.sku, p.title, p.image, p.price, p.description ?? null],
  );

export const update = (db: Q, sku: string, p: UpdateProduct) => {
  const set = pgp.helpers.sets(p);
  return db.oneOrNone<Product>(`UPDATE products SET ${set} WHERE sku = $1 RETURNING ${cols}`, [sku]);
};

export const remove = (db: Q, sku: string) =>
  db.result('DELETE FROM products WHERE sku = $1', [sku]).then((r) => r.rowCount);
