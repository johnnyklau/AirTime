import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { reconcileWorkout, type SharedWorkoutState } from '@/core';
import { workoutStateStore } from '@modules/workout-position';

/**
 * The running Workout as the shared state holds it. It is read again when the screen gains focus,
 * when the app returns to the foreground after taps on the lock screen, and on `reload`.
 */
export function useRunningWorkout() {
  const [workout, setWorkout] = useState<SharedWorkoutState | null>(() =>
    reconcileWorkout(workoutStateStore),
  );
  const reload = useCallback(() => setWorkout(reconcileWorkout(workoutStateStore)), []);

  useFocusEffect(reload);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') reload();
    });
    return () => subscription.remove();
  }, [reload]);

  return { workout, reload };
}
