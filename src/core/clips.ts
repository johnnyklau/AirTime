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

export type ClipEdge = 'start' | 'end';

/** Moves one edge of a Clip by `byMs`. The moved Clip must still pass `parseClip`, or it is refused. */
export function nudgeClip(
  video: SourceVideo,
  times: { startMs: number; endMs: number },
  edge: ClipEdge,
  byMs: number,
): Clip | ClipProblem {
  return parseClip(
    video,
    edge === 'start'
      ? { startMs: times.startMs + byMs, endMs: times.endMs }
      : { startMs: times.startMs, endMs: times.endMs + byMs },
  );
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

/** Minutes, seconds and tenths, such as "1:05.4", so a nudge of a tenth shows. */
export function formatClipTimeTenths(ms: number): string {
  const tenths = Math.floor(ms / 100);
  return `${formatClipTime(tenths * 100)}.${tenths % 10}`;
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
