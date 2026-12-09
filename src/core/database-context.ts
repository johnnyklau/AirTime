import { createContext, use } from 'react';

import type { Database } from './database';

export const DatabaseContext = createContext<Database | null>(null);

export function useDatabase(): Database {
  const db = use(DatabaseContext);
  if (!db) throw new Error('useDatabase needs a DatabaseProvider above it.');
  return db;
}
