import { desc } from 'drizzle-orm';

import type { Database } from './database';
import { historyRecords } from './schema';

/** One past Workout. It keeps the Routine's name as it was when the Workout started. */
export type HistoryRecord = typeof historyRecords.$inferSelect;

/** Every past Workout, the most recent first. */
export function listHistory(db: Database): HistoryRecord[] {
  return db
    .select()
    .from(historyRecords)
    .orderBy(desc(historyRecords.startedAt), desc(historyRecords.workoutId))
    .all();
}
