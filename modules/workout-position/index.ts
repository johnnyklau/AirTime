import { requireNativeModule } from 'expo';

import {
  recentRoutineSchema,
  type SharedWorkoutState,
  sharedWorkoutStateSchema,
  type WorkoutStateStore,
} from '@/core';

type NativeWorkoutPosition = {
  read(): string | null;
  start(json: string): void;
  end(): void;
  next(): string | null;
  previous(): string | null;
  readRecentRoutine(): string | null;
  saveRecentRoutine(json: string): void;
  clearRecentRoutine(): void;
};

const native = requireNativeModule<NativeWorkoutPosition>('WorkoutPosition');

function parse(json: string | null): SharedWorkoutState | null {
  return json === null ? null : sharedWorkoutStateSchema.parse(JSON.parse(json));
}

/** The shared Workout state in App Group storage. Hand it to the Workout operations in `@/core`. */
export const workoutStateStore: WorkoutStateStore = {
  read: () => parse(native.read()),
  start: (state) => native.start(JSON.stringify(state)),
  end: () => native.end(),
  readRecentRoutine: () => {
    const json = native.readRecentRoutine();
    return json === null ? null : recentRoutineSchema.parse(JSON.parse(json));
  },
  saveRecentRoutine: (routine) => native.saveRecentRoutine(JSON.stringify(routine)),
  clearRecentRoutine: () => native.clearRecentRoutine(),
};

export function next(): SharedWorkoutState | null {
  return parse(native.next());
}

export function previous(): SharedWorkoutState | null {
  return parse(native.previous());
}
