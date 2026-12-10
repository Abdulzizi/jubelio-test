import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createDb, type Db } from './index.js';

const dir = fileURLToPath(new URL('../../migrations/', import.meta.url));

export async function migrate(db: Db): Promise<string[]> {
  await db.none('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())');
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
  const applied: string[] = [];
  for (const name of files) {
    const sql = await readFile(dir + name, 'utf8');
    const done = await db.tx(async (t) => {
      await t.any('SELECT pg_advisory_xact_lock(727274)');
      if (await t.oneOrNone('SELECT 1 FROM schema_migrations WHERE name = $1', [name])) return false;
      await t.none(sql);
      await t.none('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
      return true;
    });
    if (done) applied.push(name);
  }
  return applied;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const db = createDb(process.env.DATABASE_URL ?? '');
  migrate(db)
    .then((applied) => console.log(applied.length ? `applied: ${applied.join(', ')}` : 'up to date'))
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => db.$pool.end());
}
