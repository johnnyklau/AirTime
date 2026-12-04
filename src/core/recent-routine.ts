import { z } from 'zod';

import type { RoutineId } from './routines';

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
