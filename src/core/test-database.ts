import path from 'node:path';

import BetterSqlite3 from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

import { type Database, prepareConnection, schema } from './database';

export function createTestDatabase(): Database {
  const db = drizzle(new BetterSqlite3(':memory:'), { schema });
  prepareConnection(db);
  migrate(db, { migrationsFolder: path.join(__dirname, 'migrations') });
  return db;
}
