import { Alert } from 'react-native';

import {
  type Database,
  reconcileWorkout,
  type SharedWorkoutState,
  type StartWorkoutRefusal,
  stopWorkout,
} from '@/core';
import { workoutStateStore } from '@modules/workout-position';

/**
 * Starts a Workout through `start` and explains a refusal. While another Workout runs, it asks
 * whether to stop that one and start `routineName` instead. Calls `onStarted` once the Workout runs.
 */
export function startWorkoutOrAsk(
  db: Database,
  routineName: string,
  start: () => SharedWorkoutState | StartWorkoutRefusal,
  onStarted: () => void,
): void {
  const result = start();
  if (result === 'routine-has-no-entries') {
    Alert.alert('This Routine has no Entries', 'Add an Exercise before you start a Workout.');
  } else if (result === 'another-workout-running') {
    const running = reconcileWorkout(db, workoutStateStore, new Date())?.routineName;
    Alert.alert('A Workout is running', `Stop “${running}” and start “${routineName}”?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Stop and Start',
        style: 'destructive',
        onPress: () => {
          stopWorkout(db, workoutStateStore, new Date());
          startWorkoutOrAsk(db, routineName, start, onStarted);
        },
      },
    ]);
  } else if (result !== 'routine-not-found') {
    onStarted();
  }
}
