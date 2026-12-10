import './env.js';
import { buildApp } from './app.js';
import { createDb } from './db/index.js';

const db = createDb(process.env.DATABASE_URL ?? '');
const app = buildApp(db, { corsOrigin: process.env.CORS_ORIGIN });

app.listen({ port: Number(process.env.PORT ?? 4000), host: '0.0.0.0' }).catch((e) => {
  app.log.error(e);
  process.exit(1);
});
