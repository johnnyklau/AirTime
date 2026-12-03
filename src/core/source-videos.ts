import { eq } from 'drizzle-orm';

import type { Database } from './database';
import { sourceVideos } from './schema';

export type SourceVideoId = number & { readonly __brand: 'SourceVideoId' };

/** `relativePath` is relative to the app's document folder, such as `media/videos/abc.mov`. */
export type SourceVideo = { id: SourceVideoId; relativePath: string; lengthMs: number };

const sourceVideoColumns = {
  id: sourceVideos.id,
  relativePath: sourceVideos.relativePath,
  lengthMs: sourceVideos.lengthMs,
};

export function parseSourceVideoId(text: string): SourceVideoId | undefined {
  const id = Number(text);
  return Number.isSafeInteger(id) && id > 0 ? (id as SourceVideoId) : undefined;
}

/** Saves a video file that is already in app storage. Throws unless `lengthMs` rounds to more than 0. */
export function addSourceVideo(
  db: Database,
  { relativePath, lengthMs }: { relativePath: string; lengthMs: number },
): SourceVideo {
  return db
    .insert(sourceVideos)
    .values({ relativePath, lengthMs: Math.round(lengthMs) })
    .returning(sourceVideoColumns)
    .get();
}

export function getSourceVideo(db: Database, id: SourceVideoId): SourceVideo | undefined {
  return db.select(sourceVideoColumns).from(sourceVideos).where(eq(sourceVideos.id, id)).get();
}
