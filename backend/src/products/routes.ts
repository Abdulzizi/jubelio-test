import type { FastifyInstance } from 'fastify';
import type { Db } from '../db/index.js';
import { pageQuery, type PageQuery } from '../pagination.js';
import { importProducts, type FetchFn } from './import.js';
import { createBody, skuParams, updateBody, type CreateProduct, type UpdateProduct } from './schemas.js';
import * as service from './service.js';

export function productRoutes(app: FastifyInstance, db: Db, fetchFn?: FetchFn) {
  app.get<{ Querystring: PageQuery }>('/products', { schema: { querystring: pageQuery } }, (req) =>
    service.listProducts(db, req.query),
  );

  app.post('/products/import', () => importProducts(db, fetchFn));

  app.get<{ Params: { sku: string } }>('/products/:sku', { schema: { params: skuParams } }, (req) =>
    service.getProduct(db, req.params.sku),
  );

  app.post<{ Body: CreateProduct }>('/products', { schema: { body: createBody } }, async (req, reply) =>
    reply.code(201).send(await service.createProduct(db, req.body)),
  );

  app.put<{ Params: { sku: string }; Body: UpdateProduct }>(
    '/products/:sku',
    { schema: { params: skuParams, body: updateBody } },
    (req) => service.updateProduct(db, req.params.sku, req.body),
  );

  app.delete<{ Params: { sku: string } }>('/products/:sku', { schema: { params: skuParams } }, async (req, reply) => {
    await service.deleteProduct(db, req.params.sku);
    return reply.code(204).send();
  });
}
