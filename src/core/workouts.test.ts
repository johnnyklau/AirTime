import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  addEntry,
  createExercise,
  createRoutine,
  type Database,
  deleteExercise,
  deleteRoutine,
  type ExerciseId,
  getRoutine,
  listHistory,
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
  startWorkoutFromLink,
  stopWorkout,
} from './index';
import { createTestDatabase } from './test-database';
import { createTestWorkoutStateStore } from './test-workout-state-store';

const startedAt = new Date('2026-12-03T07:30:00Z');
const startedAtMs = Date.UTC(2026, 11, 3, 7, 30);
const minute = 60 * 1000;
const hour = 60 * minute;
const later = (ms: number) => new Date(startedAtMs + ms);
const examples = join(__dirname, '../../modules/workout-position/examples');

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

/** Leg day: Goblet squat 3 × 12, Side plank 2 sets of a 30 second hold, then Chin tuck. */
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
  return { db, id, squat, plank, chinTuck, ...createTestWorkoutStateStore() };
}

describe('starting a Workout', () => {
  it('saves a snapshot of the Routine at the first Entry', () => {
    const { db, id, store, squat, plank, chinTuck } = legDay();

    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });

    expect(reconcileWorkout(db, store, startedAt)).toEqual({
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

    renameRoutine(db, store, id, parsed(parseRoutineName, 'Lower body'));
    moveEntry(db, third.id, 0);
    removeEntry(db, second.id);
    setTargets(db, first.id, { sets: null, reps: null, holdSeconds: null });
    addEntry(db, id, exercise(db, 'Lunge'));
    deleteExercise(db, squat);

    expect(reconcileWorkout(db, store, startedAt)).toEqual(started);
  });

  it('refuses a Routine with no Entries and starts nothing', () => {
    const { db, store } = legDay();
    const empty = routineWith(db, 'Empty', []);

    expect(startWorkout(db, store, empty, { workoutId: 'w1', now: startedAt })).toBe(
      'routine-has-no-entries',
    );
    expect(reconcileWorkout(db, store, startedAt)).toBeNull();
  });

  it('refuses a Routine that no longer exists', () => {
    const { db, id, store } = legDay();
    const gone = (id + 1) as RoutineId;

    expect(startWorkout(db, store, gone, { workoutId: 'w1', now: startedAt })).toBe(
      'routine-not-found',
    );
    expect(reconcileWorkout(db, store, startedAt)).toBeNull();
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
    expect(reconcileWorkout(db, store, startedAt)).toEqual(running);
  });

  it('starts the new Workout once the running one is stopped', () => {
    const { db, id, store, plank } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    const rehab = routineWith(db, 'Rehab', [plank]);

    stopWorkout(db, store, startedAt);
    startWorkout(db, store, rehab, { workoutId: 'w2', now: startedAt });

    expect(reconcileWorkout(db, store, startedAt)).toMatchObject({ workoutId: 'w2', routineName: 'Rehab' });
  });

  it('starts the new Workout when the running one already finished on the lock screen', () => {
    const { db, id, store, plank, finishOnLockScreen } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    finishOnLockScreen();
    const rehab = routineWith(db, 'Rehab', [plank]);

    startWorkout(db, store, rehab, { workoutId: 'w2', now: startedAt });

    expect(reconcileWorkout(db, store, startedAt)).toMatchObject({ workoutId: 'w2', routineName: 'Rehab' });
  });
});

describe('the most recent Routine, which the widget offers to start', () => {
  it('is none before the first Workout', () => {
    const { store } = legDay();

    expect(store.readRecentRoutine()).toBeNull();
  });

  it('is the Routine of the Workout that started last', () => {
    const { db, id, store, plank } = legDay();
    const rehab = routineWith(db, 'Rehab', [plank]);

    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    expect(store.readRecentRoutine()).toEqual({ routineId: id, routineName: 'Leg day' });

    stopWorkout(db, store, startedAt);
    startWorkout(db, store, rehab, { workoutId: 'w2', now: startedAt });
    expect(store.readRecentRoutine()).toEqual({ routineId: rehab, routineName: 'Rehab' });
  });

  it('stays once the Workout ends', () => {
    const { db, id, store } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });

    stopWorkout(db, store, startedAt);

    expect(store.readRecentRoutine()).toEqual({ routineId: id, routineName: 'Leg day' });
  });

  it('takes the new name when its Routine is renamed', () => {
    const { db, id, store } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    stopWorkout(db, store, startedAt);

    renameRoutine(db, store, id, parsed(parseRoutineName, 'Lower body'));

    expect(store.readRecentRoutine()).toEqual({ routineId: id, routineName: 'Lower body' });
  });

  it('keeps its name when another Routine is renamed', () => {
    const { db, id, store, plank } = legDay();
    const rehab = routineWith(db, 'Rehab', [plank]);
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });

    renameRoutine(db, store, rehab, parsed(parseRoutineName, 'Physio'));

    expect(store.readRecentRoutine()).toEqual({ routineId: id, routineName: 'Leg day' });
  });

  it('is none once its Routine is deleted, so the widget offers to create a Routine', () => {
    const { db, id, store } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    stopWorkout(db, store, startedAt);

    deleteRoutine(db, store, id);

    expect(store.readRecentRoutine()).toBeNull();
  });

  it('stays when another Routine is deleted', () => {
    const { db, id, store, plank } = legDay();
    const rehab = routineWith(db, 'Rehab', [plank]);
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });

    deleteRoutine(db, store, rehab);

    expect(store.readRecentRoutine()).toEqual({ routineId: id, routineName: 'Leg day' });
  });

  it('does not change when a start is refused', () => {
    const { db, id, store, plank } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    const rehab = routineWith(db, 'Rehab', [plank]);
    const empty = routineWith(db, 'Empty', []);

    startWorkout(db, store, rehab, { workoutId: 'w2', now: startedAt });
    stopWorkout(db, store, startedAt);
    startWorkout(db, store, empty, { workoutId: 'w3', now: startedAt });

    expect(store.readRecentRoutine()).toEqual({ routineId: id, routineName: 'Leg day' });
  });
});

describe("the widget's Start link", () => {
  it('starts the Workout of the linked Routine', () => {
    const { db, id, store } = legDay();

    const started = startWorkoutFromLink(db, store, id, { workoutId: 'w1', now: startedAt });

    expect(started).toMatchObject({ workoutId: 'w1', routineName: 'Leg day', position: 0 });
    expect(reconcileWorkout(db, store, startedAt)).toEqual(started);
    expect(store.readRecentRoutine()).toEqual({ routineId: id, routineName: 'Leg day' });
  });

  it("opens the linked Routine's running Workout instead of starting it again", () => {
    const { db, id, store, tapOnLockScreen } = legDay();
    startWorkoutFromLink(db, store, id, { workoutId: 'w1', now: startedAt });
    tapOnLockScreen(1, later(minute));

    const opened = startWorkoutFromLink(db, store, id, { workoutId: 'w2', now: later(2 * minute) });

    expect(opened).toMatchObject({ workoutId: 'w1', position: 1 });
    expect(reconcileWorkout(db, store, later(2 * minute))).toEqual(opened);
  });

  it("refuses while another Routine's Workout runs, and keeps it", () => {
    const { db, id, store, plank } = legDay();
    const running = startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    const rehab = routineWith(db, 'Rehab', [plank]);

    expect(startWorkoutFromLink(db, store, rehab, { workoutId: 'w2', now: startedAt })).toBe(
      'another-workout-running',
    );
    expect(reconcileWorkout(db, store, startedAt)).toEqual(running);
  });

  it("starts the linked Routine again once its Workout finished on the lock screen", () => {
    const { db, id, store, finishOnLockScreen } = legDay();
    startWorkoutFromLink(db, store, id, { workoutId: 'w1', now: startedAt });
    finishOnLockScreen();

    const started = startWorkoutFromLink(db, store, id, { workoutId: 'w2', now: later(hour) });

    expect(started).toMatchObject({ workoutId: 'w2', position: 0 });
    expect(listHistory(db)).toMatchObject([{ workoutId: 'w1', outcome: 'finished' }]);
  });

  it('refuses a Routine that has no Entries or no longer exists', () => {
    const { db, id, store } = legDay();
    const empty = routineWith(db, 'Empty', []);
    deleteRoutine(db, store, id);

    expect(startWorkoutFromLink(db, store, empty, { workoutId: 'w1', now: startedAt })).toBe(
      'routine-has-no-entries',
    );
    expect(startWorkoutFromLink(db, store, id, { workoutId: 'w2', now: startedAt })).toBe(
      'routine-not-found',
    );
    expect(reconcileWorkout(db, store, startedAt)).toBeNull();
  });
});

describe('ending a Workout', () => {
  it('ends a Workout that Next finished on its last Entry', () => {
    const { db, id, store, finishOnLockScreen } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });

    finishOnLockScreen();

    expect(reconcileWorkout(db, store, startedAt)).toBeNull();
    expect(store.read()).toBeNull();
  });

  it('stops a Workout early', () => {
    const { db, id, store } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });

    stopWorkout(db, store, startedAt);

    expect(reconcileWorkout(db, store, startedAt)).toBeNull();
  });

  it('does nothing when asked to stop with no Workout running', () => {
    const { db, store } = legDay();

    stopWorkout(db, store, startedAt);

    expect(reconcileWorkout(db, store, startedAt)).toBeNull();
  });
});

describe('History', () => {
  it('saves a finished Workout with every Entry reached', () => {
    const { db, id, store, finishOnLockScreen } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });

    finishOnLockScreen();
    reconcileWorkout(db, store, later(20 * minute));

    expect(listHistory(db)).toEqual([
      {
        workoutId: 'w1',
        startedAt,
        routineName: 'Leg day',
        entriesReached: 3,
        entriesTotal: 3,
        outcome: 'finished',
      },
    ]);
  });

  it('saves a stopped Workout as stopped early with the Entries reached', () => {
    const { db, id, store, tapOnLockScreen } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    tapOnLockScreen(1, later(5 * minute));

    stopWorkout(db, store, later(10 * minute));

    expect(listHistory(db)).toEqual([
      {
        workoutId: 'w1',
        startedAt,
        routineName: 'Leg day',
        entriesReached: 2,
        entriesTotal: 3,
        outcome: 'stopped_early',
      },
    ]);
  });

  it('saves a Workout stopped on its first Entry as one Entry reached', () => {
    const { db, id, store } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });

    stopWorkout(db, store, later(minute));

    expect(listHistory(db)).toMatchObject([{ entriesReached: 1, outcome: 'stopped_early' }]);
  });

  it('saves nothing while a Workout runs', () => {
    const { db, id, store, tapOnLockScreen } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    tapOnLockScreen(2, later(5 * minute));

    reconcileWorkout(db, store, later(10 * minute));

    expect(listHistory(db)).toEqual([]);
  });

  it('keeps the Routine name from the day of the Workout after a rename and a delete', () => {
    const { db, id, store, finishOnLockScreen } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    renameRoutine(db, store, id, parsed(parseRoutineName, 'Lower body'));
    finishOnLockScreen();
    reconcileWorkout(db, store, later(20 * minute));
    const saved = listHistory(db);

    renameRoutine(db, store, id, parsed(parseRoutineName, 'Legs and core'));
    deleteRoutine(db, store, id);

    expect(saved).toMatchObject([{ routineName: 'Leg day' }]);
    expect(listHistory(db)).toEqual(saved);
  });

  it('lists the most recent Workout first', () => {
    const { db, id, store, plank } = legDay();
    const rehab = routineWith(db, 'Rehab', [plank]);
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    stopWorkout(db, store, later(minute));
    startWorkout(db, store, rehab, { workoutId: 'w2', now: later(2 * minute) });
    stopWorkout(db, store, later(3 * minute));

    expect(listHistory(db).map((record) => record.routineName)).toEqual(['Rehab', 'Leg day']);
  });
});

describe('saving each Workout exactly once', () => {
  it('saves a finished Workout once when reconcile runs twice', () => {
    const { db, id, store, finishOnLockScreen } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    finishOnLockScreen();

    reconcileWorkout(db, store, later(20 * minute));
    reconcileWorkout(db, store, later(20 * minute));

    expect(listHistory(db)).toHaveLength(1);
  });

  it('saves a stopped Workout once when stop is tapped twice', () => {
    const { db, id, store } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });

    stopWorkout(db, store, later(minute));
    stopWorkout(db, store, later(minute));

    expect(listHistory(db)).toHaveLength(1);
  });

  it('saves the Workout once when the app closes after saving and before ending it', () => {
    const { db, id, store, finishOnLockScreen, crashOnNextEnd } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    finishOnLockScreen();
    crashOnNextEnd('before-clearing');
    expect(() => reconcileWorkout(db, store, later(20 * minute))).toThrow();

    expect(reconcileWorkout(db, store, later(30 * minute))).toBeNull();

    expect(listHistory(db)).toMatchObject([{ workoutId: 'w1', outcome: 'finished' }]);
  });

  it('saves a stopped Workout once when the app closes partway through the stop', () => {
    const { db, id, store, crashOnNextEnd } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    crashOnNextEnd('before-clearing');
    expect(() => stopWorkout(db, store, later(minute))).toThrow();

    stopWorkout(db, store, later(2 * minute));

    expect(reconcileWorkout(db, store, later(2 * minute))).toBeNull();
    expect(listHistory(db)).toMatchObject([{ workoutId: 'w1', outcome: 'stopped_early' }]);
  });

  it('keeps the saved Workout when the app closes right after ending it', () => {
    const { db, id, store, finishOnLockScreen, crashOnNextEnd } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    finishOnLockScreen();
    crashOnNextEnd('after-clearing');
    expect(() => reconcileWorkout(db, store, later(20 * minute))).toThrow();

    expect(reconcileWorkout(db, store, later(30 * minute))).toBeNull();

    expect(listHistory(db)).toMatchObject([{ workoutId: 'w1', outcome: 'finished' }]);
  });
});

describe('ending a Workout untouched for more than 3 hours', () => {
  it('keeps a Workout running at exactly 3 hours since the last tap', () => {
    const { db, id, store } = legDay();
    const started = startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });

    expect(reconcileWorkout(db, store, later(3 * hour))).toEqual(started);
    expect(listHistory(db)).toEqual([]);
  });

  it('ends a Workout as stopped early once 3 hours pass without a tap', () => {
    const { db, id, store, tapOnLockScreen } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    tapOnLockScreen(1, later(10 * minute));

    expect(reconcileWorkout(db, store, later(10 * minute + 3 * hour + 1))).toBeNull();

    expect(store.read()).toBeNull();
    expect(listHistory(db)).toEqual([
      {
        workoutId: 'w1',
        startedAt,
        routineName: 'Leg day',
        entriesReached: 2,
        entriesTotal: 3,
        outcome: 'stopped_early',
      },
    ]);
  });

  it('stops at the same moment as Next and Previous in the Swift package', () => {
    const { db, store } = legDay();
    const limit = JSON.parse(readFileSync(join(examples, 'untouched/three-hours.json'), 'utf8'));
    const untouched = sharedWorkoutStateSchema.parse(
      JSON.parse(readFileSync(join(examples, limit.workout), 'utf8')),
    );
    store.start(untouched);

    expect(reconcileWorkout(db, store, new Date(limit.lastRunningAtMs))).toEqual(untouched);
    expect(reconcileWorkout(db, store, new Date(limit.firstNotRunningAtMs))).toBeNull();
    expect(listHistory(db)).toMatchObject([
      { workoutId: untouched.workoutId, outcome: 'stopped_early' },
    ]);
  });

  it('counts the 3 hours from the last tap, not from the start', () => {
    const { db, id, store, tapOnLockScreen } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    tapOnLockScreen(1, later(2 * hour));

    expect(reconcileWorkout(db, store, later(4 * hour))).toMatchObject({ workoutId: 'w1' });
    expect(listHistory(db)).toEqual([]);
  });

  it('ends a Workout that finished on the lock screen as finished, however long ago', () => {
    const { db, id, store, finishOnLockScreen } = legDay();
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });
    finishOnLockScreen();

    reconcileWorkout(db, store, later(24 * hour));

    expect(listHistory(db)).toMatchObject([{ outcome: 'finished', entriesReached: 3 }]);
  });

  it('lets a new Workout start once the forgotten one has ended', () => {
    const { db, id, store, plank } = legDay();
    const rehab = routineWith(db, 'Rehab', [plank]);
    startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });

    const started = startWorkout(db, store, rehab, { workoutId: 'w2', now: later(5 * hour) });

    expect(started).toMatchObject({ workoutId: 'w2' });
    expect(listHistory(db)).toMatchObject([{ workoutId: 'w1', outcome: 'stopped_early' }]);
  });
});

describe('a shared file that cannot be read', () => {
  it('counts a damaged Workout state as no Workout running, and removes it', () => {
    const { db, store, damageWorkoutState } = legDay();
    damageWorkoutState();

    expect(reconcileWorkout(db, store, startedAt)).toBeNull();

    expect(store.read()).toBeNull();
    expect(listHistory(db)).toEqual([]);
  });

  it('starts a new Workout in place of a damaged one', () => {
    const { db, id, store, damageWorkoutState } = legDay();
    damageWorkoutState();

    const started = startWorkout(db, store, id, { workoutId: 'w1', now: startedAt });

    expect(started).toMatchObject({ workoutId: 'w1', position: 0 });
    expect(reconcileWorkout(db, store, startedAt)).toEqual(started);
  });

  it('shows no Workout without the App Group, and does not throw', () => {
    const { db, store, loseAppGroup } = legDay();
    loseAppGroup();

    expect(reconcileWorkout(db, store, startedAt)).toBeNull();
  });

  it('counts a damaged most recent Routine as none, and clears it', () => {
    const { db, id, store, damageRecentRoutine } = legDay();
    damageRecentRoutine();

    renameRoutine(db, store, id, parsed(parseRoutineName, 'Lower body'));

    expect(store.readRecentRoutine()).toBeNull();
  });

  it('renames and deletes a Routine without the App Group', () => {
    const { db, id, store, loseAppGroup } = legDay();
    loseAppGroup();

    renameRoutine(db, store, id, parsed(parseRoutineName, 'Lower body'));
    expect(getRoutine(db, id)?.name).toBe('Lower body');
    deleteRoutine(db, store, id);
    expect(getRoutine(db, id)).toBeUndefined();
  });
});
