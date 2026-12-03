import { eq } from 'drizzle-orm';

import type { Clip } from './clips';
import type { Database } from './database';
import { exercises } from './schema';

export type ExerciseId = number & { readonly __brand: 'ExerciseId' };

/** A trimmed, non-blank name. Get one from `parseExerciseName`. */
export type ExerciseName = string & { readonly __brand: 'ExerciseName' };

export type Exercise = { id: ExerciseId; name: string; notes: string };

const exerciseColumns = { id: exercises.id, name: exercises.name, notes: exercises.notes };

const byName = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

export function parseExerciseName(text: string): ExerciseName | undefined {
  const name = text.trim();
  return name === '' ? undefined : (name as ExerciseName);
}

export function parseExerciseId(text: string): ExerciseId | undefined {
  const id = Number(text);
  return Number.isSafeInteger(id) && id > 0 ? (id as ExerciseId) : undefined;
}

/** What shows an Exercise: one Clip, one photo, or neither, never both. */
export type ExerciseShownBy =
  | { clip?: Clip; photoPath?: never }
  | { clip?: never; photoPath?: string };

/** `photoPath` is relative to the app's document folder, such as `media/photos/abc.jpg`. */
export function createExercise(
  db: Database,
  {
    name,
    notes = '',
    clip,
    photoPath,
  }: { name: ExerciseName; notes?: string } & ExerciseShownBy,
): Exercise {
  return db
    .insert(exercises)
    .values({
      name,
      notes: notes.trim(),
      sourceVideoId: clip?.sourceVideoId,
      clipStartMs: clip?.startMs,
      clipEndMs: clip?.endMs,
      photoRelativePath: photoPath,
    })
    .returning(exerciseColumns)
    .get();
}

export function getExercise(db: Database, id: ExerciseId): Exercise | undefined {
  return db.select(exerciseColumns).from(exercises).where(eq(exercises.id, id)).get();
}

export function editExercise(
  db: Database,
  id: ExerciseId,
  { name, notes }: { name: ExerciseName; notes: string },
): void {
  db.update(exercises)
    .set({ name, notes: notes.trim() })
    .where(eq(exercises.id, id))
    .run();
}

export function deleteExercise(db: Database, id: ExerciseId): void {
  db.delete(exercises).where(eq(exercises.id, id)).run();
}

/** Every Exercise whose name contains `search`, ignoring case, sorted by name. */
export function listExercises(db: Database, search = ''): Exercise[] {
  const query = search.trim().toLocaleLowerCase();
  return db
    .select(exerciseColumns)
    .from(exercises)
    .all()
    .filter((exercise) => exercise.name.toLocaleLowerCase().includes(query))
    .sort((a, b) => byName.compare(a.name, b.name) || a.id - b.id);
}
