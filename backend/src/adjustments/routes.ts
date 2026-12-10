import type { FastifyInstance } from 'fastify';
import type { Db } from '../db/index.js';
import { pageQuery, type PageQuery } from '../pagination.js';
import { createBody, idParams, updateBody, type CreateAdjustment, type UpdateAdjustment } from './schemas.js';
import * as service from './service.js';

export function adjustmentRoutes(app: FastifyInstance, db: Db) {
  app.get<{ Querystring: PageQuery }>('/adjustments', { schema: { querystring: pageQuery } }, (req) =>
    service.listAdjustments(db, req.query),
  );

  app.get<{ Params: { id: number } }>('/adjustments/:id', { schema: { params: idParams } }, (req) =>
    service.getAdjustment(db, req.params.id),
  );

  app.post<{ Body: CreateAdjustment }>('/adjustments', { schema: { body: createBody } }, async (req, reply) =>
    reply.code(201).send(await service.createAdjustment(db, req.body)),
  );

  app.put<{ Params: { id: number }; Body: UpdateAdjustment }>(
    '/adjustments/:id',
    { schema: { params: idParams, body: updateBody } },
    (req) => service.updateAdjustment(db, req.params.id, req.body),
  );

  app.delete<{ Params: { id: number } }>('/adjustments/:id', { schema: { params: idParams } }, async (req, reply) => {
    await service.deleteAdjustment(db, req.params.id);
    return reply.code(204).send();
  });
}
