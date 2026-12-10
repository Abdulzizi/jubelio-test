import '../src/env.js';
import { buildApp, type AppOptions } from '../src/app.js';
import { createDb } from '../src/db/index.js';
import { migrate } from '../src/db/migrate.js';

export async function setup(opts?: AppOptions) {
  const db = createDb(process.env.TEST_DATABASE_URL ?? '');
  await migrate(db);
  const app = buildApp(db, opts);
  await app.ready();
  const reset = () => db.none('TRUNCATE adjustment_transactions, products RESTART IDENTITY CASCADE');
  const close = async () => {
    await app.close();
    await db.$pool.end();
  };
  return { db, app, reset, close };
}

export const product = (sku: string, price = 10) => ({ sku, title: `Product ${sku}`, image: 'https://example.com/a.png', price });
