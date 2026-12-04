import { uuid } from 'expo';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Alert } from 'react-native';

import { startWorkoutOrAsk } from '@/components/start-workout';
import { getRoutine, parseRoutineId, startWorkoutFromLink, useDatabase } from '@/core';
import { workoutStateStore } from '@modules/workout-position';

/** The widget's Start button opens this link. It starts the Routine's Workout and opens it. */
export default function StartWorkoutLink() {
  const db = useDatabase();
  const router = useRouter();
  const { routineId } = useLocalSearchParams<{ routineId: string }>();

  useEffect(() => {
    const id = parseRoutineId(routineId);
    const routine = id && getRoutine(db, id);
    if (!routine) {
      router.replace('/');
      Alert.alert('This Routine no longer exists');
      return;
    }
    // The Routine stays underneath, so a refused start leaves the user on it.
    router.replace({ pathname: '/routines/[id]', params: { id: routine.id } });
    startWorkoutOrAsk(
      db,
      routine.name,
      () =>
        startWorkoutFromLink(db, workoutStateStore, routine.id, {
          workoutId: uuid.v4(),
          now: new Date(),
        }),
      () => router.push('/workout'),
    );
  }, [db, router, routineId]);

  return null;
}
