import type { Database } from './database';
import { getRoutine, type RoutineId, type Targets } from './routines';
import type { SharedWorkoutState } from './shared-workout-state';

/**
 * The running Workout, which the app, the Live Activity and the widget share. On the device this is
 * the native module, and only its Next and Previous change the position.
 */
export type WorkoutStateStore = {
  read(): SharedWorkoutState | null;
  start(state: SharedWorkoutState): void;
  end(): void;
};

export type StartWorkoutRefusal =
  | 'routine-not-found'
  | 'routine-has-no-entries'
  | 'another-workout-running';

/**
 * Starts a Workout from a snapshot of the Routine, so editing the Routine later does not change the
 * Workout. Refuses a Routine with no Entries, and refuses while another Workout runs.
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
  if (reconcileWorkout(store)) return 'another-workout-running';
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
  return state;
}

/**
 * The running Workout, or `null` when none runs. A Workout that Next finished on its last Entry,
 * in the app or on the lock screen, ends here. Call it whenever the app shows the Workout.
 */
export function reconcileWorkout(store: WorkoutStateStore): SharedWorkoutState | null {
  const state = store.read();
  if (!state?.finished) return state;
  endWorkout(store);
  return null;
}

/** Stops the running Workout early. One that already finished ends as finished instead. */
export function stopWorkout(store: WorkoutStateStore): void {
  if (reconcileWorkout(store)) endWorkout(store);
}

/** Every way a Workout ends, finished or stopped early, comes through here. */
function endWorkout(store: WorkoutStateStore): void {
  store.end();
}

function presentTargets({ sets, reps, holdSeconds }: Targets) {
  return {
    ...(sets === null ? {} : { sets }),
    ...(reps === null ? {} : { reps }),
    ...(holdSeconds === null ? {} : { holdSeconds }),
  };
}
