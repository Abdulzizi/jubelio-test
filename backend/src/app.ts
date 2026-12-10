import cors from '@fastify/cors';
import Fastify from 'fastify';
import { adjustmentRoutes } from './adjustments/routes.js';
import type { Db } from './db/index.js';
import { AppError } from './errors.js';
import type { FetchFn } from './products/import.js';
import { productRoutes } from './products/routes.js';

const pgErrors: Record<string, [number, string]> = {
  '23505': [409, 'CONFLICT'],
  '23503': [404, 'NOT_FOUND'],
  '23514': [422, 'INSUFFICIENT_STOCK'],
  '22P02': [400, 'VALIDATION_ERROR'],
};

export interface AppOptions {
  corsOrigin?: string;
  fetch?: FetchFn;
}

export function buildApp(db: Db, opts: AppOptions = {}) {
  const app = Fastify({
    ajv: { customOptions: { removeAdditional: false, coerceTypes: true, allErrors: false } },
  });

  app.register(cors, { origin: opts.corsOrigin ?? true, methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'] });

  app.setErrorHandler((err: any, req, reply) => {
    const send = (status: number, code: string, message: string, details?: unknown) =>
      reply.code(status).send({ error: { code, message, ...(details === undefined ? {} : { details }) } });
    if (err instanceof AppError) return send(err.statusCode, err.code, err.message, err.details);
    if (err.validation) {
      const extra = err.validation[0]?.params?.additionalProperty;
      return send(400, 'VALIDATION_ERROR', extra ? `${err.message}: '${extra}'` : err.message, err.validation);
    }
    const mapped = typeof err.code === 'string' ? pgErrors[err.code] : undefined;
    if (mapped) return send(mapped[0], mapped[1], err.detail ?? err.message);
    if (err.statusCode && err.statusCode < 500) return send(err.statusCode, 'VALIDATION_ERROR', err.message);
    req.log.error(err);
    return send(500, 'INTERNAL_ERROR', 'Internal server error');
  });

  app.setNotFoundHandler((_req, reply) =>
    reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Route not found' } }),
  );

  productRoutes(app, db, opts.fetch);
  adjustmentRoutes(app, db);
  return app;
}
