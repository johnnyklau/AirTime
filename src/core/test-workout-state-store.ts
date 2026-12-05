import { recentRoutineSchema } from './recent-routine';
import { sharedWorkoutStateSchema } from './shared-workout-state';
import type { WorkoutStateStore } from './workouts';

/**
 * Keeps the shared state as JSON, as the App Group file does, and parses it on every read.
 * `tapOnLockScreen` and `finishOnLockScreen` stand in for Next and Previous from the Live Activity.
 * `crashOnNextEnd` makes the next `end` throw, as if the app closed just before or just after the
 * state was cleared.
 */
export function createTestWorkoutStateStore() {
  let json: string | null = null;
  let recentRoutineJson: string | null = null;
  let crashOnEnd: 'before-clearing' | 'after-clearing' | null = null;
  const store: WorkoutStateStore = {
    read: () => (json === null ? null : sharedWorkoutStateSchema.parse(JSON.parse(json))),
    start: (state) => {
      json = JSON.stringify(state);
    },
    end: () => {
      const crash = crashOnEnd;
      crashOnEnd = null;
      if (crash === 'before-clearing') throw new Error('The app closed');
      json = null;
      if (crash === 'after-clearing') throw new Error('The app closed');
    },
    readRecentRoutine: () =>
      recentRoutineJson === null ? null : recentRoutineSchema.parse(JSON.parse(recentRoutineJson)),
    saveRecentRoutine: (routine) => {
      recentRoutineJson = JSON.stringify(routine);
    },
    clearRecentRoutine: () => {
      recentRoutineJson = null;
    },
  };
  function running() {
    const state = store.read();
    if (!state) throw new Error('No Workout is running');
    return state;
  }
  function tapOnLockScreen(position: number, at: Date) {
    json = JSON.stringify({ ...running(), position, lastTapAtMs: at.getTime() });
  }
  function finishOnLockScreen() {
    json = JSON.stringify({ ...running(), position: running().entries.length - 1, finished: true });
  }
  function crashOnNextEnd(when: 'before-clearing' | 'after-clearing') {
    crashOnEnd = when;
  }
  return { store, tapOnLockScreen, finishOnLockScreen, crashOnNextEnd };
}
