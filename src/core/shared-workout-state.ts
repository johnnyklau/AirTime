import { z } from 'zod';

import type { ExerciseId } from './exercises';

const positiveWholeNumber = z.number().int().positive();

export const sharedWorkoutStateSchema = z
  .strictObject({
    workoutId: z.string().min(1),
    routineName: z.string(),
    startedAtMs: z.number().int(),
    entries: z
      .array(
        z.strictObject({
          exerciseId: positiveWholeNumber.transform((id) => id as ExerciseId),
          exerciseName: z.string(),
          targets: z.strictObject({
            sets: positiveWholeNumber.optional(),
            reps: positiveWholeNumber.optional(),
            holdSeconds: positiveWholeNumber.optional(),
          }),
        }),
      )
      .min(1),
    position: z.number().int().min(0),
    lastTapAtMs: z.number().int(),
    finished: z.boolean(),
  })
  .refine((state) => state.position < state.entries.length, {
    message: 'The position is outside the Entries.',
    path: ['position'],
  });

export type SharedWorkoutState = z.infer<typeof sharedWorkoutStateSchema>;
