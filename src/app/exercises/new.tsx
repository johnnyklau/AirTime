import { Stack, useRouter } from 'expo-router';

import { ExerciseForm } from '@/components/exercise-form';
import { createExercise, useDatabase } from '@/core';

export default function NewExerciseScreen() {
  const db = useDatabase();
  const router = useRouter();
  return (
    <>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button onPress={() => router.back()}>Cancel</Stack.Toolbar.Button>
      </Stack.Toolbar>
      <ExerciseForm
        onSave={(details) => {
          createExercise(db, details);
          router.back();
        }}
      />
    </>
  );
}
