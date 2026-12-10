import type { Db } from '../db/index.js';
import { notFound } from '../errors.js';
import { paged, type PageQuery } from '../pagination.js';
import * as repo from './repository.js';
import type { CreateProduct, UpdateProduct } from './schemas.js';

export const listProducts = (db: Db, q: PageQuery) =>
  db.task(async (t) => paged(await repo.list(t, q.limit, (q.page - 1) * q.limit), q, await repo.count(t)));

export const getProduct = async (db: Db, sku: string) => {
  const p = await repo.get(db, sku);
  if (!p) throw notFound(`Product ${sku} not found`);
  return p;
};

export const createProduct = (db: Db, body: CreateProduct) => repo.insert(db, body);

export const updateProduct = async (db: Db, sku: string, body: UpdateProduct) => {
  const p = await repo.update(db, sku, body);
  if (!p) throw notFound(`Product ${sku} not found`);
  return p;
};

export const deleteProduct = async (db: Db, sku: string) => {
  if (!(await repo.remove(db, sku))) throw notFound(`Product ${sku} not found`);
};
