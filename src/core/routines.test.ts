import { describe, expect, it } from '@jest/globals';

import {
  addEntries,
  addEntry,
  createExercise,
  createRoutine,
  type Database,
  deleteExercise,
  deleteRoutine,
  type ExerciseId,
  getEntry,
  getRoutine,
  listExercises,
  listRoutines,
  listRoutinesUsingExercise,
  moveEntry,
  parseEntryId,
  parseExerciseName,
  parseRoutineId,
  parseRoutineName,
  parseTarget,
  removeEntry,
  renameRoutine,
  type RoutineId,
  type Target,
  type Targets,
  setTargets,
} from './index';
import { createTestDatabase } from './test-database';
import { createTestWorkoutStateStore } from './test-workout-state-store';

function exercise(db: Database, text: string): ExerciseId {
  const name = parseExerciseName(text);
  if (!name) throw new Error(`"${text}" is not an Exercise name`);
  return createExercise(db, { name }).id;
}

function routineName(text: string) {
  const name = parseRoutineName(text);
  if (!name) throw new Error(`"${text}" is not a Routine name`);
  return name;
}

function routine(db: Database, text: string): RoutineId {
  return createRoutine(db, { name: routineName(text) }).id;
}

function target(value: number): Target {
  const parsed = parseTarget(String(value));
  if (!parsed) throw new Error(`${value} is not a Target`);
  return parsed;
}

const noTargets: Targets = { sets: null, reps: null, holdSeconds: null };

/** The Exercise name of each Entry, in the Routine's order. */
function entryNames(db: Database, id: RoutineId) {
  return getRoutine(db, id)?.entries.map((entry) => entry.exerciseName);
}

/** A Routine whose Entries hold the named Exercises in order, one new Exercise per name. */
function routineWith(...names: string[]) {
  const db = createTestDatabase();
  const id = routine(db, 'Legs');
  const entryIds = names.map((name) => addEntry(db, id, exercise(db, name)));
  return { db, id, entryIds, store: createTestWorkoutStateStore().store };
}

describe('creating, renaming and deleting a Routine', () => {
  it('creates an empty Routine with a trimmed name', () => {
    const db = createTestDatabase();

    const id = routine(db, '  Leg day  ');

    expect(getRoutine(db, id)).toEqual({ id, name: 'Leg day', entries: [] });
    expect(listRoutines(db)).toEqual([{ id, name: 'Leg day', entryCount: 0 }]);
  });

  it('refuses a blank name', () => {
    expect(parseRoutineName('')).toBeUndefined();
    expect(parseRoutineName('  \n ')).toBeUndefined();
  });

  it('renames a Routine and keeps its Entries', () => {
    const { db, id, store } = routineWith('Squat');

    renameRoutine(db, store, id, routineName('Lower body'));

    expect(getRoutine(db, id)?.name).toBe('Lower body');
    expect(entryNames(db, id)).toEqual(['Squat']);
  });

  it('deletes a Routine with its Entries and keeps its Exercises in the library', () => {
    const { db, id, store } = routineWith('Squat', 'Lunge');
    const rehab = routine(db, 'Rehab');

    deleteRoutine(db, store, id);

    expect(getRoutine(db, id)).toBeUndefined();
    expect(listRoutines(db)).toEqual([{ id: rehab, name: 'Rehab', entryCount: 0 }]);
    expect(listExercises(db).map((e) => e.name)).toEqual(['Lunge', 'Squat']);
  });
});

describe('the Routines list', () => {
  it('shows each Routine with its number of Entries, sorted by name', () => {
    const db = createTestDatabase();
    const squat = exercise(db, 'Squat');
    const plank = exercise(db, 'Plank');
    const push = routine(db, 'push');
    const legs = routine(db, 'Legs');
    const core = routine(db, 'Core');
    addEntry(db, legs, squat);
    addEntry(db, legs, squat);
    addEntry(db, legs, plank);
    addEntry(db, core, plank);

    expect(listRoutines(db)).toEqual([
      { id: core, name: 'Core', entryCount: 1 },
      { id: legs, name: 'Legs', entryCount: 3 },
      { id: push, name: 'push', entryCount: 0 },
    ]);
  });
});

describe('adding Entries', () => {
  it('adds each new Entry at the end, with no Targets', () => {
    const { db, id, entryIds } = routineWith('Squat', 'Lunge', 'Plank');

    expect(getRoutine(db, id)?.entries).toEqual([
      expect.objectContaining({ id: entryIds[0], exerciseName: 'Squat', targets: noTargets }),
      expect.objectContaining({ id: entryIds[1], exerciseName: 'Lunge', targets: noTargets }),
      expect.objectContaining({ id: entryIds[2], exerciseName: 'Plank', targets: noTargets }),
    ]);
  });

  it('adds an Exercise that is already in the Routine as a separate Entry', () => {
    const db = createTestDatabase();
    const id = routine(db, 'Legs');
    const squat = exercise(db, 'Squat');
    const lunge = exercise(db, 'Lunge');

    const warmUp = addEntry(db, id, squat);
    addEntry(db, id, lunge);
    const finisher = addEntry(db, id, squat);

    expect(entryNames(db, id)).toEqual(['Squat', 'Lunge', 'Squat']);
    expect(warmUp).not.toBe(finisher);
    expect(listRoutines(db)[0].entryCount).toBe(3);
  });

  it('uses the same Exercise in several Routines', () => {
    const db = createTestDatabase();
    const squat = exercise(db, 'Squat');
    const legs = routine(db, 'Legs');
    const full = routine(db, 'Full body');

    addEntry(db, legs, squat);
    addEntry(db, full, squat);

    expect(entryNames(db, legs)).toEqual(['Squat']);
    expect(entryNames(db, full)).toEqual(['Squat']);
  });

  it('adds after the last Entry when an earlier one was removed', () => {
    const { db, id, entryIds } = routineWith('Squat', 'Lunge');
    removeEntry(db, entryIds[0]);

    addEntry(db, id, exercise(db, 'Plank'));

    expect(entryNames(db, id)).toEqual(['Lunge', 'Plank']);
  });
});

describe('adding several Exercises at once', () => {
  it('adds them after the existing Entries, in the order given, with no Targets', () => {
    const { db, id } = routineWith('Squat');
    const plank = exercise(db, 'Plank');
    const bridge = exercise(db, 'Bridge');
    const lunge = exercise(db, 'Lunge');

    const added = addEntries(db, id, [plank, bridge, lunge]);

    expect(getRoutine(db, id)?.entries.slice(1)).toEqual([
      expect.objectContaining({ id: added[0], exerciseName: 'Plank', targets: noTargets }),
      expect.objectContaining({ id: added[1], exerciseName: 'Bridge', targets: noTargets }),
      expect.objectContaining({ id: added[2], exerciseName: 'Lunge', targets: noTargets }),
    ]);
    expect(entryNames(db, id)).toEqual(['Squat', 'Plank', 'Bridge', 'Lunge']);
  });

  it('adds an Exercise given twice, or already in the Routine, as separate Entries', () => {
    const db = createTestDatabase();
    const id = routine(db, 'Legs');
    const squat = exercise(db, 'Squat');
    const plank = exercise(db, 'Plank');
    addEntry(db, id, squat);

    addEntries(db, id, [plank, squat, plank]);

    expect(entryNames(db, id)).toEqual(['Squat', 'Plank', 'Squat', 'Plank']);
  });

  it('adds none of them when one Exercise no longer exists', () => {
    const { db, id } = routineWith('Squat');
    const plank = exercise(db, 'Plank');
    const deleted = exercise(db, 'Deleted');
    deleteExercise(db, deleted);

    expect(() => addEntries(db, id, [plank, deleted])).toThrow();

    expect(entryNames(db, id)).toEqual(['Squat']);
  });

  it('creates a new Routine holding them in the order given', () => {
    const db = createTestDatabase();
    const bridge = exercise(db, 'Bridge');
    const plank = exercise(db, 'Plank');

    const { id } = createRoutine(db, { name: routineName('Core'), exerciseIds: [plank, bridge] });

    expect(entryNames(db, id)).toEqual(['Plank', 'Bridge']);
    expect(listRoutines(db)).toEqual([{ id, name: 'Core', entryCount: 2 }]);
  });

  it('creates no Routine when one Exercise no longer exists', () => {
    const db = createTestDatabase();
    const plank = exercise(db, 'Plank');
    const deleted = exercise(db, 'Deleted');
    deleteExercise(db, deleted);

    expect(() =>
      createRoutine(db, { name: routineName('Core'), exerciseIds: [plank, deleted] }),
    ).toThrow();

    expect(listRoutines(db)).toEqual([]);
  });
});

describe('removing an Entry', () => {
  it('removes only that Entry and keeps the order of the rest', () => {
    const { db, id, entryIds } = routineWith('Squat', 'Lunge', 'Plank');

    removeEntry(db, entryIds[1]);

    expect(entryNames(db, id)).toEqual(['Squat', 'Plank']);
    expect(getEntry(db, entryIds[1])).toBeUndefined();
  });

  it('removes one of two Entries for the same Exercise and keeps the other', () => {
    const db = createTestDatabase();
    const id = routine(db, 'Legs');
    const squat = exercise(db, 'Squat');
    const warmUp = addEntry(db, id, squat);
    const finisher = addEntry(db, id, squat);

    removeEntry(db, warmUp);

    expect(getRoutine(db, id)?.entries.map((entry) => entry.id)).toEqual([finisher]);
    expect(listExercises(db).map((e) => e.name)).toEqual(['Squat']);
  });
});

describe('reordering Entries', () => {
  it('moves the first Entry to the end', () => {
    const { db, id, entryIds } = routineWith('Squat', 'Lunge', 'Plank');

    moveEntry(db, entryIds[0], 2);

    expect(entryNames(db, id)).toEqual(['Lunge', 'Plank', 'Squat']);
  });

  it('moves the last Entry to the start', () => {
    const { db, id, entryIds } = routineWith('Squat', 'Lunge', 'Plank');

    moveEntry(db, entryIds[2], 0);

    expect(entryNames(db, id)).toEqual(['Plank', 'Squat', 'Lunge']);
  });

  it('moves an Entry up or down one place', () => {
    const { db, id, entryIds } = routineWith('Squat', 'Lunge', 'Plank', 'Bridge');

    moveEntry(db, entryIds[1], 2);
    expect(entryNames(db, id)).toEqual(['Squat', 'Plank', 'Lunge', 'Bridge']);

    moveEntry(db, entryIds[1], 1);
    expect(entryNames(db, id)).toEqual(['Squat', 'Lunge', 'Plank', 'Bridge']);
  });

  it('keeps an Entry at the end when moved past either end', () => {
    const { db, id, entryIds } = routineWith('Squat', 'Lunge', 'Plank');

    moveEntry(db, entryIds[0], -1);
    expect(entryNames(db, id)).toEqual(['Squat', 'Lunge', 'Plank']);

    moveEntry(db, entryIds[2], 3);
    expect(entryNames(db, id)).toEqual(['Squat', 'Lunge', 'Plank']);
  });

  it('keeps duplicate Entries and their Targets apart when they move', () => {
    const db = createTestDatabase();
    const id = routine(db, 'Legs');
    const squat = exercise(db, 'Squat');
    const warmUp = addEntry(db, id, squat);
    addEntry(db, id, exercise(db, 'Lunge'));
    const finisher = addEntry(db, id, squat);
    setTargets(db, warmUp, { ...noTargets, reps: target(5) });
    setTargets(db, finisher, { ...noTargets, reps: target(20) });

    moveEntry(db, finisher, 0);

    expect(getRoutine(db, id)?.entries.map((e) => [e.exerciseName, e.targets.reps])).toEqual([
      ['Squat', 20],
      ['Squat', 5],
      ['Lunge', null],
    ]);
  });

  it('leaves other Routines in their order', () => {
    const { db, id, entryIds } = routineWith('Squat', 'Lunge');
    const other = routine(db, 'Other');
    addEntry(db, other, exercise(db, 'Plank'));
    addEntry(db, other, exercise(db, 'Bridge'));

    moveEntry(db, entryIds[0], 1);

    expect(entryNames(db, id)).toEqual(['Lunge', 'Squat']);
    expect(entryNames(db, other)).toEqual(['Plank', 'Bridge']);
  });

  it('keeps the new order when Entries are added and removed afterwards', () => {
    const { db, id, entryIds } = routineWith('Squat', 'Lunge', 'Plank');
    moveEntry(db, entryIds[0], 2);

    removeEntry(db, entryIds[2]);
    addEntry(db, id, exercise(db, 'Bridge'));

    expect(entryNames(db, id)).toEqual(['Lunge', 'Squat', 'Bridge']);
  });
});

describe('Targets', () => {
  it('sets sets, reps and hold time on one Entry only', () => {
    const { db, id, entryIds } = routineWith('Squat', 'Plank');

    setTargets(db, entryIds[0], { sets: target(3), reps: target(12), holdSeconds: null });
    setTargets(db, entryIds[1], { sets: target(4), reps: null, holdSeconds: target(30) });

    expect(getRoutine(db, id)?.entries.map((entry) => entry.targets)).toEqual([
      { sets: 3, reps: 12, holdSeconds: null },
      { sets: 4, reps: null, holdSeconds: 30 },
    ]);
  });

  it('gives the same Exercise different Targets in different Routines', () => {
    const db = createTestDatabase();
    const squat = exercise(db, 'Squat');
    const strength = addEntry(db, routine(db, 'Strength'), squat);
    const volume = addEntry(db, routine(db, 'Volume'), squat);

    setTargets(db, strength, { sets: target(4), reps: target(8), holdSeconds: null });
    setTargets(db, volume, { sets: target(3), reps: target(12), holdSeconds: null });

    expect(getEntry(db, strength)?.targets).toEqual({ sets: 4, reps: 8, holdSeconds: null });
    expect(getEntry(db, volume)?.targets).toEqual({ sets: 3, reps: 12, holdSeconds: null });
  });

  it('clears every Target', () => {
    const { db, entryIds } = routineWith('Squat');
    setTargets(db, entryIds[0], { sets: target(3), reps: target(12), holdSeconds: target(5) });

    setTargets(db, entryIds[0], noTargets);

    expect(getEntry(db, entryIds[0])?.targets).toEqual(noTargets);
  });

  it('reads blank text as no Target', () => {
    expect(parseTarget('')).toBeNull();
    expect(parseTarget('   ')).toBeNull();
  });

  it('reads a whole number above zero, ignoring spaces around it', () => {
    expect(parseTarget('12')).toBe(12);
    expect(parseTarget(' 3 ')).toBe(3);
  });

  it('refuses zero, negative, fractional and non-number text', () => {
    for (const text of ['0', '-3', '1.5', 'ten', '3 sets', '1e400']) {
      expect(parseTarget(text)).toBeUndefined();
    }
  });
});

describe('deleting an Exercise that Routines use', () => {
  it('names each Routine that uses it once, sorted by name, before it is deleted', () => {
    const db = createTestDatabase();
    const squat = exercise(db, 'Squat');
    const plank = exercise(db, 'Plank');
    const rehab = routine(db, 'Rehab');
    const legs = routine(db, 'Legs');
    const core = routine(db, 'Core');
    addEntry(db, rehab, squat);
    addEntry(db, legs, squat);
    addEntry(db, legs, squat);
    addEntry(db, core, plank);

    expect(listRoutinesUsingExercise(db, squat)).toEqual([
      { id: legs, name: 'Legs' },
      { id: rehab, name: 'Rehab' },
    ]);
    expect(listRoutinesUsingExercise(db, exercise(db, 'Unused'))).toEqual([]);
  });

  it('removes every Entry that uses it and keeps the other Entries in order', () => {
    const db = createTestDatabase();
    const squat = exercise(db, 'Squat');
    const lunge = exercise(db, 'Lunge');
    const legs = routine(db, 'Legs');
    const rehab = routine(db, 'Rehab');
    addEntry(db, legs, squat);
    addEntry(db, legs, lunge);
    addEntry(db, legs, squat);
    addEntry(db, rehab, squat);

    deleteExercise(db, squat);

    expect(entryNames(db, legs)).toEqual(['Lunge']);
    expect(entryNames(db, rehab)).toEqual([]);
    expect(listRoutines(db).map((r) => [r.name, r.entryCount])).toEqual([
      ['Legs', 1],
      ['Rehab', 0],
    ]);
    expect(listRoutinesUsingExercise(db, squat)).toEqual([]);
  });
});

describe('reading ids from a route', () => {
  it('accepts the id of a saved Routine and a saved Entry', () => {
    const { db, id, entryIds } = routineWith('Squat');

    const routineId = parseRoutineId(String(id));
    const entryId = parseEntryId(String(entryIds[0]));

    expect(routineId && getRoutine(db, routineId)?.name).toBe('Legs');
    expect(entryId && getEntry(db, entryId)?.exerciseName).toBe('Squat');
  });

  it('refuses text that is not a whole positive number', () => {
    for (const text of ['', 'new', '0', '-1', '1.5']) {
      expect(parseRoutineId(text)).toBeUndefined();
      expect(parseEntryId(text)).toBeUndefined();
    }
  });
});

