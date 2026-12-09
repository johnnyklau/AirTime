import { asc, count, eq, sql } from 'drizzle-orm';

import type { Database } from './database';
import type { ExerciseId } from './exercises';
import { recentRoutine } from './recent-routine';
import { entries, exercises, routines } from './schema';
import type { WorkoutStateStore } from './workouts';

export type RoutineId = number & { readonly __brand: 'RoutineId' };
export type EntryId = number & { readonly __brand: 'EntryId' };

/** A trimmed, non-blank name. Get one from `parseRoutineName`. */
export type RoutineName = string & { readonly __brand: 'RoutineName' };

/** A whole number above zero. Get one from `parseTarget`. */
export type Target = number & { readonly __brand: 'Target' };

/** Each Target is optional, so `null` means the Entry has none. */
export type Targets = { sets: Target | null; reps: Target | null; holdSeconds: Target | null };

export type Routine = { id: RoutineId; name: string };

export type Entry = { id: EntryId; exerciseId: ExerciseId; exerciseName: string; targets: Targets };

const byName = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

const entryColumns = {
  id: entries.id,
  exerciseId: entries.exerciseId,
  exerciseName: exercises.name,
  sets: entries.sets,
  reps: entries.reps,
  holdSeconds: entries.holdSeconds,
};

function toEntry({ sets, reps, holdSeconds, ...entry }: Omit<Entry, 'targets'> & Targets): Entry {
  return { ...entry, targets: { sets, reps, holdSeconds } };
}

function parsePositiveInteger(text: string): number | undefined {
  const value = Number(text);
  return text.trim() !== '' && Number.isSafeInteger(value) && value > 0 ? value : undefined;
}

export function parseRoutineName(text: string): RoutineName | undefined {
  const name = text.trim();
  return name === '' ? undefined : (name as RoutineName);
}

export function parseRoutineId(text: string): RoutineId | undefined {
  return parsePositiveInteger(text) as RoutineId | undefined;
}

export function parseEntryId(text: string): EntryId | undefined {
  return parsePositiveInteger(text) as EntryId | undefined;
}

/**
 * Reads a Target the user typed. Blank text means no Target and gives `null`.
 * Anything that is not a whole number above zero is refused and gives `undefined`.
 */
export function parseTarget(text: string): Target | null | undefined {
  if (text.trim() === '') return null;
  return parsePositiveInteger(text) as Target | undefined;
}

/** Creates the Routine with one Entry per Exercise, in the order given, or nothing at all. */
export function createRoutine(
  db: Database,
  { name, exerciseIds = [] }: { name: RoutineName; exerciseIds?: readonly ExerciseId[] },
): Routine {
  return db.transaction((tx) => {
    const routine = tx
      .insert(routines)
      .values({ name })
      .returning({ id: routines.id, name: routines.name })
      .get();
    addEntries(tx, routine.id, exerciseIds);
    return routine;
  });
}

/** Renames the Routine, and the most recent Routine that the widget shows when it is this one. */
export function renameRoutine(
  db: Database,
  store: WorkoutStateStore,
  id: RoutineId,
  name: RoutineName,
): void {
  db.update(routines).set({ name }).where(eq(routines.id, id)).run();
  if (recentRoutine(store)?.routineId === id) {
    store.saveRecentRoutine({ routineId: id, routineName: name });
  }
}

/**
 * Deletes the Routine and its Entries. The Exercises stay in the library. When it is the most
 * recent Routine, the widget no longer offers to start it.
 */
export function deleteRoutine(db: Database, store: WorkoutStateStore, id: RoutineId): void {
  db.delete(routines).where(eq(routines.id, id)).run();
  if (recentRoutine(store)?.routineId === id) store.clearRecentRoutine();
}

/** Every Routine with its number of Entries, sorted by name. */
export function listRoutines(db: Database): (Routine & { entryCount: number })[] {
  return db
    .select({ id: routines.id, name: routines.name, entryCount: count(entries.id) })
    .from(routines)
    .leftJoin(entries, eq(entries.routineId, routines.id))
    .groupBy(routines.id)
    .all()
    .sort((a, b) => byName.compare(a.name, b.name) || a.id - b.id);
}

/** The Routine with its Entries in order. */
export function getRoutine(
  db: Database,
  id: RoutineId,
): (Routine & { entries: Entry[] }) | undefined {
  const routine = db
    .select({ id: routines.id, name: routines.name })
    .from(routines)
    .where(eq(routines.id, id))
    .get();
  if (!routine) return undefined;
  const rows = db
    .select(entryColumns)
    .from(entries)
    .innerJoin(exercises, eq(exercises.id, entries.exerciseId))
    .where(eq(entries.routineId, id))
    .orderBy(asc(entries.position))
    .all();
  return { ...routine, entries: rows.map(toEntry) };
}

/** Every Routine that has an Entry for the Exercise, sorted by name. */
export function listRoutinesUsingExercise(db: Database, exerciseId: ExerciseId): Routine[] {
  return db
    .selectDistinct({ id: routines.id, name: routines.name })
    .from(routines)
    .innerJoin(entries, eq(entries.routineId, routines.id))
    .where(eq(entries.exerciseId, exerciseId))
    .all()
    .sort((a, b) => byName.compare(a.name, b.name) || a.id - b.id);
}

/** Adds the Exercise as a new last Entry with no Targets, even if the Routine already has it. */
export function addEntry(db: Database, routineId: RoutineId, exerciseId: ExerciseId): EntryId {
  return db
    .insert(entries)
    .values({
      routineId,
      exerciseId,
      position: sql`(SELECT coalesce(max(${entries.position}), -1) + 1 FROM ${entries} WHERE ${entries.routineId} = ${routineId})`,
    })
    .returning({ id: entries.id })
    .get().id;
}

/**
 * Adds one new last Entry per Exercise, in the order given, with no Targets.
 * If any Exercise no longer exists it throws and adds none.
 */
export function addEntries(
  db: Database,
  routineId: RoutineId,
  exerciseIds: readonly ExerciseId[],
): EntryId[] {
  return db.transaction((tx) =>
    exerciseIds.map((exerciseId) => addEntry(tx, routineId, exerciseId)),
  );
}

export function getEntry(db: Database, id: EntryId): Entry | undefined {
  const row = db
    .select(entryColumns)
    .from(entries)
    .innerJoin(exercises, eq(exercises.id, entries.exerciseId))
    .where(eq(entries.id, id))
    .get();
  return row && toEntry(row);
}

export function removeEntry(db: Database, id: EntryId): void {
  db.delete(entries).where(eq(entries.id, id)).run();
}

export function setTargets(db: Database, id: EntryId, targets: Targets): void {
  db.update(entries).set(targets).where(eq(entries.id, id)).run();
}

/**
 * Moves the Entry to `toIndex` in its Routine's order, counted from 0, and shifts the
 * Entries in between by one. An index past either end moves it to that end.
 */
export function moveEntry(db: Database, id: EntryId, toIndex: number): void {
  db.transaction((tx) => {
    const moved = tx
      .select({ routineId: entries.routineId })
      .from(entries)
      .where(eq(entries.id, id))
      .get();
    if (!moved) return;
    const inRoutine = eq(entries.routineId, moved.routineId);
    const order = tx
      .select({ id: entries.id })
      .from(entries)
      .where(inRoutine)
      .orderBy(asc(entries.position))
      .all()
      .map((entry) => entry.id)
      .filter((entryId) => entryId !== id);
    order.splice(Math.min(Math.max(toIndex, 0), order.length), 0, id);

    // SQLite checks (routine_id, position) is unique after each row, so park every
    // Entry on a negative position before writing the new order.
    tx.update(entries)
      .set({ position: sql`-1 - ${entries.position}` })
      .where(inRoutine)
      .run();
    order.forEach((entryId, position) => {
      tx.update(entries).set({ position }).where(eq(entries.id, entryId)).run();
    });
  });
}
