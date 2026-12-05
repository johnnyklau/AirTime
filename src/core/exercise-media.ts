import { eq } from 'drizzle-orm';

import type { Clip } from './clips';
import type { Database } from './database';
import type { ExerciseId, ExerciseName } from './exercises';
import { exercises } from './schema';

/** Why an Exercise refused a Clip or a photo: it already shows the other one. */
export type ExerciseMediaProblem = 'exercise-has-clip' | 'exercise-has-photo';

/**
 * Attaches, replaces, or with `null` removes the Exercise's photo. `photoPath` is relative to the
 * app's document folder. Refuses a photo while the Exercise has a Clip.
 */
export function setExercisePhoto(
  db: Database,
  id: ExerciseId,
  photoPath: string | null,
): 'exercise-has-clip' | undefined {
  if (photoPath !== null && shownBy(db, id)?.sourceVideoId != null) return 'exercise-has-clip';
  db.update(exercises).set({ photoRelativePath: photoPath }).where(eq(exercises.id, id)).run();
}

/**
 * Attaches a Clip to the Exercise, or changes it, and renames the Exercise when `name` is given.
 * Both change in one write, and the notes are left alone. Refuses a Clip while the Exercise has a
 * photo, and then changes nothing.
 */
export function setExerciseClip(
  db: Database,
  id: ExerciseId,
  clip: Clip,
  name?: ExerciseName,
): 'exercise-has-photo' | undefined {
  if (shownBy(db, id)?.photoPath != null) return 'exercise-has-photo';
  db.update(exercises)
    .set({
      sourceVideoId: clip.sourceVideoId,
      clipStartMs: clip.startMs,
      clipEndMs: clip.endMs,
      ...(name && { name }),
    })
    .where(eq(exercises.id, id))
    .run();
}

/** The photo's path relative to the app's document folder, if the Exercise has a photo. */
export function getExercisePhoto(db: Database, id: ExerciseId): string | undefined {
  return shownBy(db, id)?.photoPath ?? undefined;
}

function shownBy(db: Database, id: ExerciseId) {
  return db
    .select({
      sourceVideoId: exercises.sourceVideoId,
      photoPath: exercises.photoRelativePath,
    })
    .from(exercises)
    .where(eq(exercises.id, id))
    .get();
}
