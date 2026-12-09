import { isNotNull } from 'drizzle-orm';

import type { Database } from './database';
import { exercises, sourceVideos } from './schema';

/** The phone has no room for a copy of a picked file. */
export class NotEnoughSpaceError extends Error {
  constructor(
    readonly neededBytes: number,
    readonly freeBytes: number,
  ) {
    super(`Needs ${neededBytes} bytes, and ${freeBytes} bytes are free.`);
  }
}

/** The paths in `storedPaths` that no Source Video and no Exercise photo refers to. */
export function findUnreferencedMedia(db: Database, storedPaths: readonly string[]): string[] {
  const referenced = new Set<string>();
  for (const { path } of db.select({ path: sourceVideos.relativePath }).from(sourceVideos).all()) {
    referenced.add(path);
  }
  for (const { path } of db
    .select({ path: exercises.photoRelativePath })
    .from(exercises)
    .where(isNotNull(exercises.photoRelativePath))
    .all()) {
    if (path) referenced.add(path);
  }
  return storedPaths.filter((path) => !referenced.has(path));
}
