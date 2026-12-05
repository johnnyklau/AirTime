import type { Database } from './database';
import { type RecentRoutine, recentRoutine } from './recent-routine';
import { getRoutine, type RoutineId, type Targets } from './routines';
import { historyRecords } from './schema';
import { readOrRemove } from './shared-files';
import type { SharedWorkoutState } from './shared-workout-state';

/**
 * The running Workout and the most recent Routine, which the app, the Live Activity and the widget
 * share. On the device this is the native module, and only its Next and Previous change the
 * position.
 */
export type WorkoutStateStore = {
  read(): SharedWorkoutState | null;
  start(state: SharedWorkoutState): void;
  end(): void;
  /** Kept apart from the running Workout, so `end` leaves it for the widget's Start button. */
  readRecentRoutine(): RecentRoutine | null;
  saveRecentRoutine(routine: RecentRoutine): void;
  clearRecentRoutine(): void;
};

export type StartWorkoutRefusal =
  | 'routine-not-found'
  | 'routine-has-no-entries'
  | 'another-workout-running';

/**
 * Starts a Workout from a snapshot of the Routine, so editing the Routine later does not change the
 * Workout, and saves the Routine as the most recent one. Refuses a Routine with no Entries, and
 * refuses while another Workout runs.
 */
export function startWorkout(
  db: Database,
  store: WorkoutStateStore,
  routineId: RoutineId,
  { workoutId, now }: { workoutId: string; now: Date },
): SharedWorkoutState | StartWorkoutRefusal {
  const routine = getRoutine(db, routineId);
  if (!routine) return 'routine-not-found';
  if (routine.entries.length === 0) return 'routine-has-no-entries';
  if (reconcileWorkout(db, store, now)) return 'another-workout-running';
  const state: SharedWorkoutState = {
    workoutId,
    routineName: routine.name,
    startedAtMs: now.getTime(),
    entries: routine.entries.map(({ exerciseId, exerciseName, targets }) => ({
      exerciseId,
      exerciseName,
      targets: presentTargets(targets),
    })),
    position: 0,
    lastTapAtMs: now.getTime(),
    finished: false,
  };
  store.start(state);
  store.saveRecentRoutine({ routineId: routine.id, routineName: routine.name });
  return state;
}

/**
 * Starts the Routine's Workout for the widget's Start link. A Workout of that same Routine that is
 * already running is returned instead of refused, so a second tap on Start, or a widget that has not
 * caught up yet, opens the running Workout.
 */
export function startWorkoutFromLink(
  db: Database,
  store: WorkoutStateStore,
  routineId: RoutineId,
  options: { workoutId: string; now: Date },
): SharedWorkoutState | StartWorkoutRefusal {
  const running = reconcileWorkout(db, store, options.now);
  if (running && recentRoutine(store)?.routineId === routineId) return running;
  return startWorkout(db, store, routineId, options);
}

/** A Workout with no tap for longer than this ends as stopped early on its next reconcile. */
const untouchedLimitMs = 3 * 60 * 60 * 1000;

/**
 * The running Workout, or `null` when none runs. A Workout that Next finished on its last Entry,
 * in the app or on the lock screen, ends here as finished. One untouched for more than 3 hours
 * before `now` ends here as stopped early. A state that cannot be read counts as none and is
 * removed. Call it whenever the app shows the Workout.
 */
export function reconcileWorkout(
  db: Database,
  store: WorkoutStateStore,
  now: Date,
): SharedWorkoutState | null {
  const state = readOrRemove(() => store.read(), () => store.end());
  if (!state) return null;
  if (state.finished) {
    endWorkout(db, store, state, 'finished');
    return null;
  }
  if (now.getTime() - state.lastTapAtMs > untouchedLimitMs) {
    endWorkout(db, store, state, 'stopped_early');
    return null;
  }
  return state;
}

/** Stops the running Workout early. One that already finished ends as finished instead. */
export function stopWorkout(db: Database, store: WorkoutStateStore, now: Date): void {
  const state = reconcileWorkout(db, store, now);
  if (state) endWorkout(db, store, state, 'stopped_early');
}

/**
 * Every way a Workout ends comes through here. History is written first and keyed by the Workout
 * id, so a crash before the shared state is cleared only makes the next reconcile end it again,
 * and that second write is ignored.
 */
function endWorkout(
  db: Database,
  store: WorkoutStateStore,
  state: SharedWorkoutState,
  outcome: 'finished' | 'stopped_early',
): void {
  db.insert(historyRecords)
    .values({
      workoutId: state.workoutId,
      startedAt: new Date(state.startedAtMs),
      routineName: state.routineName,
      entriesReached: state.position + 1,
      entriesTotal: state.entries.length,
      outcome,
    })
    .onConflictDoNothing()
    .run();
  store.end();
}

function presentTargets({ sets, reps, holdSeconds }: Targets) {
  return {
    ...(sets === null ? {} : { sets }),
    ...(reps === null ? {} : { reps }),
    ...(holdSeconds === null ? {} : { holdSeconds }),
  };
}
