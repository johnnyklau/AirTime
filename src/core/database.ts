import { sql } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

import * as schema from './schema';

export type Database = BaseSQLiteDatabase<'sync', unknown, typeof schema>;

export { schema };

export function prepareConnection(db: Database): void {
  db.run(sql`PRAGMA foreign_keys = ON`);
}
