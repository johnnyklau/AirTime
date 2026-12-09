import { asc, desc, eq, isNotNull, type SQL } from 'drizzle-orm';

import type { Database } from './database';
import type { ExerciseId } from './exercises';
import { NotEnoughSpaceError } from './media';
import { exercises, sourceVideos } from './schema';

export type SourceVideoId = number & { readonly __brand: 'SourceVideoId' };

/** `relativePath` is relative to the app's document folder, such as `media/videos/abc.mov`. */
export type SourceVideo = { id: SourceVideoId; relativePath: string; lengthMs: number };

/** An Exercise that one of a Source Video's Clips shows. */
export type ClipExercise = { id: ExerciseId; name: string; startMs: number; endMs: number };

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

/** A video the Photos picker returned. `lengthMs` is missing when the picker could not read it. */
export type PickedVideo = { uri: string; lengthMs?: number | null };

export type AddedSourceVideos = {
  /** In the order picked. */
  added: SourceVideo[];
  /** Picked videos that could not be read or copied. */
  unreadable: number;
  /** Set when the phone ran out of space. No video after the one that did not fit was tried. */
  notEnoughSpace?: NotEnoughSpaceError;
};

/**
 * Copies and saves each picked video, one at a time in the order picked. `copy` puts the file in app
 * storage and returns its relative path, and the Source Video is saved only after it returns. A video
 * that cannot be read or copied is counted and skipped. `NotEnoughSpaceError` from `copy` stops the
 * batch and keeps the videos already added.
 */
export async function addSourceVideos(
  db: Database,
  picked: readonly PickedVideo[],
  copy: (uri: string) => Promise<string>,
): Promise<AddedSourceVideos> {
  const added: SourceVideo[] = [];
  let unreadable = 0;
  for (const { uri, lengthMs } of picked) {
    if (!lengthMs || Math.round(lengthMs) <= 0) {
      unreadable += 1;
      continue;
    }
    let relativePath: string;
    try {
      relativePath = await copy(uri);
    } catch (error) {
      if (error instanceof NotEnoughSpaceError) return { added, unreadable, notEnoughSpace: error };
      unreadable += 1;
      continue;
    }
    added.push(addSourceVideo(db, { relativePath, lengthMs }));
  }
  return { added, unreadable };
}

export function getSourceVideo(db: Database, id: SourceVideoId): SourceVideo | undefined {
  return db.select(sourceVideoColumns).from(sourceVideos).where(eq(sourceVideos.id, id)).get();
}

/** Every Source Video, newest first, each with the Exercises from its Clips in the order they play. */
export function listSourceVideos(db: Database): (SourceVideo & { exercises: ClipExercise[] })[] {
  const videos = db
    .select(sourceVideoColumns)
    .from(sourceVideos)
    .orderBy(desc(sourceVideos.id))
    .all()
    .map((video) => ({ ...video, exercises: [] as ClipExercise[] }));
  const byId = new Map(videos.map((video) => [video.id, video]));
  for (const { sourceVideoId, ...exercise } of selectClipExercises(
    db,
    isNotNull(exercises.sourceVideoId),
  )) {
    byId.get(sourceVideoId)?.exercises.push(exercise);
  }
  return videos;
}

/** The Exercises from one Source Video's Clips, in the order they play. */
export function listVideoClips(db: Database, id: SourceVideoId): ClipExercise[] {
  return selectClipExercises(db, eq(exercises.sourceVideoId, id)).map(
    ({ sourceVideoId: _, ...exercise }) => exercise,
  );
}

/** Where marking more Clips carries on: the latest end among `clips`, or 0:00 with none. */
export function resumePointMs(clips: readonly { startMs: number; endMs: number }[]): number {
  return Math.max(0, ...clips.map((clip) => clip.endMs));
}

/** Exercises with a Clip, by start then end. */
function selectClipExercises(
  db: Database,
  where: SQL,
): (ClipExercise & { sourceVideoId: SourceVideoId })[] {
  return db
    .select({
      sourceVideoId: exercises.sourceVideoId,
      id: exercises.id,
      name: exercises.name,
      startMs: exercises.clipStartMs,
      endMs: exercises.clipEndMs,
    })
    .from(exercises)
    .where(where)
    .orderBy(asc(exercises.clipStartMs), asc(exercises.clipEndMs), asc(exercises.id))
    .all()
    .flatMap(({ sourceVideoId, startMs, endMs, ...exercise }) =>
      sourceVideoId === null || startMs === null || endMs === null
        ? []
        : [{ ...exercise, sourceVideoId, startMs, endMs }],
    );
}

/**
 * Deletes the Source Video. Its Exercises keep their name, notes and Entries, and have no Clip.
 * The launch cleanup deletes the video file once no row refers to it.
 */
export function deleteSourceVideo(db: Database, id: SourceVideoId): void {
  db.transaction((tx) => {
    tx.update(exercises)
      .set({ sourceVideoId: null, clipStartMs: null, clipEndMs: null })
      .where(eq(exercises.sourceVideoId, id))
      .run();
    tx.delete(sourceVideos).where(eq(sourceVideos.id, id)).run();
  });
}
