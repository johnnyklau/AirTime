import { describe, expect, it } from '@jest/globals';

import {
  addEntry,
  createExercise,
  createRoutine,
  type Database,
  deleteExercise,
  type ExerciseId,
  getRoutine,
  moveEntry,
  parseExerciseName,
  parseRoutineName,
  parseTarget,
  reconcileWorkout,
  removeEntry,
  renameRoutine,
  type RoutineId,
  sharedWorkoutStateSchema,
  setTargets,
  startWorkout,
  stopWorkout,
  type WorkoutStateStore,
} from './index';
import { createTestDatabase } from './test-database';

const startedAt = new Date('2026-12-03T07:30:00Z');
const startedAtMs = Date.UTC(2026, 11, 3, 7, 30);

/**
 * Keeps the shared state as JSON, as the App Group file does, and parses it on every read.
 * `finishOnLockScreen` stands in for Next on the last Entry from the Live Activity.
 */
function memoryStore() {
  let json: string | null = null;
  const store: WorkoutStateStore = {
    read: () => (json === null ? null : sharedWorkoutStateSchema.parse(JSON.parse(json))),
    start: (state) => {
      json = JSON.stringify(state);
    },
    end: () => {
      json = null;
    },
  };
  function finishOnLockScreen() {
    const state = store.read();
    if (!state) throw new Error('No Workout is running');
    json = JSON.stringify({ ...state, position: state.entries.length - 1, finished: true });
  }
  return { store, finishOnLockScreen };
}

function parsed<T>(parse: (text: string) => T | undefined, text: string): T {
  const value = parse(text);
  if (value === undefined) throw new Error(`"${text}" does not parse`);
  return value;
}

function exercise(db: Database, text: string): ExerciseId {
  return createExercise(db, { name: parsed(parseExerciseName, text) }).id;
}

function routineWith(db: Database, routineName: string, exerciseIds: ExerciseId[]): RoutineId {
  const id = createRoutine(db, { name: parsed(parseRoutineName, routineName) }).id;
  for (const exerciseId of exerciseIds) addEntry(db, id, exerciseId);
  return id;
}

/** Leg day: Goblet squat 3 × 12, then Side plank with 2 sets of a 30 second hold, then Chin tuck. */
function legDay() {
  const db = createTestDatabase();
  const squat = exercise(db, 'Goblet squat');
  const plank = exercise(db, 'Side plank');
  const chinTuck = exercise(db, 'Chin tuck');
  const id = routineWith(db, 'Leg day', [squat, plank, chinTuck]);
  const [first, second] = getRoutine(db, id)?.entries ?? [];
  const target = (value: number) => parsed(parseTarget, String(value));
  setTargets(db, first.id, { sets: target(3), reps: target(12), holdSeconds: null });
  setTargets(db, second.id, { sets: target(2), reps: null, holdSeconds: target(30) });
  return { db, id, squat, plank, chinTuck, ...memoryStore() };
}

describe('starting a Workout', () => {
  it('saves a snapshot of the Routine at the first Entry', () => {
    const { db, id, store, squat, plank, chinTuck } = legDay();

    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });

    expect(reconcileWorkout(store)).toEqual({
      workoutId: 'w1',
      routineName: 'Leg day',
      startedAtMs,
      entries: [
        { exerciseId: squat, exerciseName: 'Goblet squat', targets: { sets: 3, reps: 12 } },
        { exerciseId: plank, exerciseName: 'Side plank', targets: { sets: 2, holdSeconds: 30 } },
        { exerciseId: chinTuck, exerciseName: 'Chin tuck', targets: {} },
      ],
      position: 0,
      lastTapAtMs: startedAtMs,
      finished: false,
    });
  });

  it('keeps the running Workout as it was when the Routine is edited', () => {
    const { db, id, store, squat } = legDay();
    const started = startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    const [first, second, third] = getRoutine(db, id)?.entries ?? [];

    renameRoutine(db, id, parsed(parseRoutineName, 'Lower body'));
    moveEntry(db, third.id, 0);
    removeEntry(db, second.id);
    setTargets(db, first.id, { sets: null, reps: null, holdSeconds: null });
    addEntry(db, id, exercise(db, 'Lunge'));
    deleteExercise(db, squat);

    expect(reconcileWorkout(store)).toEqual(started);
  });

  it('refuses a Routine with no Entries and starts nothing', () => {
    const { db, store } = legDay();
    const empty = routineWith(db, 'Empty', []);

    expect(startWorkout(db, store, empty, { workoutId: 'w1', now: startedAt })).toBe(
      'routine-has-no-entries',
    );
    expect(reconcileWorkout(store)).toBeNull();
  });

  it('refuses a Routine that no longer exists', () => {
    const { db, id, store } = legDay();
    const gone = (id + 1) as RoutineId;

    expect(startWorkout(db, store, gone, { workoutId: 'w1', now: startedAt })).toBe(
      'routine-not-found',
    );
    expect(reconcileWorkout(store)).toBeNull();
  });
});

describe('one Workout at a time', () => {
  it('refuses to start while another Workout runs, and keeps the running one', () => {
    const { db, id, store, plank } = legDay();
    const running = startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    const rehab = routineWith(db, 'Rehab', [plank]);

    expect(startWorkout(db, store, rehab, { workoutId: 'w2', now: startedAt })).toBe(
      'another-workout-running',
    );
    expect(reconcileWorkout(store)).toEqual(running);
  });

  it('starts the new Workout once the running one is stopped', () => {
    const { db, id, store, plank } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    const rehab = routineWith(db, 'Rehab', [plank]);

    stopWorkout(store);
    startWorkout(db, store, rehab, { workoutId: 'w2', now: startedAt });

    expect(reconcileWorkout(store)).toMatchObject({ workoutId: 'w2', routineName: 'Rehab' });
  });

  it('starts the new Workout when the running one already finished on the lock screen', () => {
    const { db, id, store, plank, finishOnLockScreen } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    finishOnLockScreen();
    const rehab = routineWith(db, 'Rehab', [plank]);

    startWorkout(db, store, rehab, { workoutId: 'w2', now: startedAt });

    expect(reconcileWorkout(store)).toMatchObject({ workoutId: 'w2', routineName: 'Rehab' });
  });
});

describe('ending a Workout', () => {
  it('ends a Workout that Next finished on its last Entry', () => {
    const { db, id, store, finishOnLockScreen } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });

    finishOnLockScreen();

    expect(reconcileWorkout(store)).toBeNull();
    expect(store.read()).toBeNull();
  });

  it('stops a Workout early', () => {
    const { db, id, store } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });

    stopWorkout(store);

    expect(reconcileWorkout(store)).toBeNull();
  });

  it('does nothing when asked to stop with no Workout running', () => {
    const { store } = legDay();

    stopWorkout(store);

    expect(reconcileWorkout(store)).toBeNull();
  });
});
