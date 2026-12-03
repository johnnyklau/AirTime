import { requireNativeModule } from 'expo';

import { sharedWorkoutStateSchema, type SharedWorkoutState } from '@/core/shared-workout-state';

type NativeWorkoutPosition = {
  read(): string | null;
  next(): string | null;
  previous(): string | null;
};

const native = requireNativeModule<NativeWorkoutPosition>('WorkoutPosition');

function parse(json: string | null): SharedWorkoutState | null {
  return json === null ? null : sharedWorkoutStateSchema.parse(JSON.parse(json));
}

export function readWorkoutState(): SharedWorkoutState | null {
  return parse(native.read());
}

export function next(): SharedWorkoutState | null {
  return parse(native.next());
}

export function previous(): SharedWorkoutState | null {
  return parse(native.previous());
}
