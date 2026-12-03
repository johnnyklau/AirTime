import { eq } from 'drizzle-orm';

import type { Database } from './database';
import type { ExerciseId, ExerciseName } from './exercises';
import { exercises, sourceVideos } from './schema';
import type { SourceVideo, SourceVideoId } from './source-videos';

/** A time range inside one Source Video, in whole milliseconds. Get one from `parseClip`. */
export type Clip = {
  readonly sourceVideoId: SourceVideoId;
  readonly startMs: number;
  readonly endMs: number;
} & { readonly __brand: 'Clip' };

export type ClipProblem = 'start-not-before-end' | 'outside-video';

/** A Clip with the Source Video file it plays from. */
export type PlayableClip = { startMs: number; endMs: number; videoPath: string };

/** Rounds both times to whole milliseconds, then checks them against the Source Video. */
export function parseClip(
  video: SourceVideo,
  times: { startMs: number; endMs: number },
): Clip | ClipProblem {
  const startMs = Math.round(times.startMs);
  const endMs = Math.round(times.endMs);
  if (!(startMs >= 0 && endMs <= video.lengthMs)) return 'outside-video';
  if (!(startMs < endMs)) return 'start-not-before-end';
  return { sourceVideoId: video.id, startMs, endMs } as Clip;
}

/** The name a Clip's Exercise gets when the user skips naming it, such as "Clip 0:05–0:12". */
export function defaultClipName({ startMs, endMs }: Clip): ExerciseName {
  return `Clip ${formatClipTime(startMs)}–${formatClipTime(endMs)}` as ExerciseName;
}

/** Minutes and seconds, such as "1:05". */
export function formatClipTime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** The Exercise's Clip with the Source Video it is in, so its times can be changed. */
export function getClipToChange(
  db: Database,
  id: ExerciseId,
): { video: SourceVideo; startMs: number; endMs: number } | undefined {
  const row = db
    .select({
      video: {
        id: sourceVideos.id,
        relativePath: sourceVideos.relativePath,
        lengthMs: sourceVideos.lengthMs,
      },
      startMs: exercises.clipStartMs,
      endMs: exercises.clipEndMs,
    })
    .from(exercises)
    .innerJoin(sourceVideos, eq(exercises.sourceVideoId, sourceVideos.id))
    .where(eq(exercises.id, id))
    .get();
  if (!row || row.startMs === null || row.endMs === null) return undefined;
  return { video: row.video, startMs: row.startMs, endMs: row.endMs };
}

/** Gives the Exercise this Clip in place of its old one. Get `clip` from `parseClip`, as when marking. */
export function changeClip(db: Database, id: ExerciseId, clip: Clip): void {
  db.update(exercises)
    .set({ sourceVideoId: clip.sourceVideoId, clipStartMs: clip.startMs, clipEndMs: clip.endMs })
    .where(eq(exercises.id, id))
    .run();
}

export function getExerciseClip(db: Database, id: ExerciseId): PlayableClip | undefined {
  const row = db
    .select({
      startMs: exercises.clipStartMs,
      endMs: exercises.clipEndMs,
      videoPath: sourceVideos.relativePath,
    })
    .from(exercises)
    .innerJoin(sourceVideos, eq(exercises.sourceVideoId, sourceVideos.id))
    .where(eq(exercises.id, id))
    .get();
  if (!row || row.startMs === null || row.endMs === null) return undefined;
  return { startMs: row.startMs, endMs: row.endMs, videoPath: row.videoPath };
}
