import { z } from 'zod';

import type { RoutineId } from './routines';
import { readOrRemove } from './shared-files';
import type { WorkoutStateStore } from './workouts';

/**
 * The Routine of the most recently started Workout, which the widget offers to start again. It is
 * kept apart from the shared Workout state, so ending a Workout never removes it.
 */
export const recentRoutineSchema = z.strictObject({
  routineId: z
    .number()
    .int()
    .positive()
    .transform((id) => id as RoutineId),
  routineName: z.string(),
});

export type RecentRoutine = z.infer<typeof recentRoutineSchema>;

/** The most recent Routine in the store, or `null`. One that cannot be read is cleared. */
export function recentRoutine(store: WorkoutStateStore): RecentRoutine | null {
  return readOrRemove(
    () => store.readRecentRoutine(),
    () => store.clearRecentRoutine(),
  );
}
