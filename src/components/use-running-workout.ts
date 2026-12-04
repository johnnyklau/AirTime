import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { reconcileWorkout, type SharedWorkoutState, useDatabase } from '@/core';
import { workoutStateStore } from '@modules/workout-position';

/**
 * The running Workout as the shared state holds it. It is reconciled again when the screen gains
 * focus, when the app returns to the foreground after taps on the lock screen, and on `reload`, so a
 * Workout that ended in the meantime is saved to History then.
 */
export function useRunningWorkout() {
  const db = useDatabase();
  const [workout, setWorkout] = useState<SharedWorkoutState | null>(() =>
    reconcileWorkout(db, workoutStateStore, new Date()),
  );
  const reload = useCallback(
    () => setWorkout(reconcileWorkout(db, workoutStateStore, new Date())),
    [db],
  );

  useFocusEffect(reload);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') reload();
    });
    return () => subscription.remove();
  }, [reload]);

  return { workout, reload };
}
