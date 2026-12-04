import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';

import { ExerciseForm } from '@/components/exercise-form';
import { ExercisePhoto } from '@/components/exercise-photo';
import { createExercise, useDatabase } from '@/core';

export default function NewExerciseScreen() {
  const db = useDatabase();
  const router = useRouter();
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  return (
    <>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button onPress={() => router.back()}>Cancel</Stack.Toolbar.Button>
      </Stack.Toolbar>
      <ExerciseForm
        media={<ExercisePhoto photoPath={photoPath} onChange={setPhotoPath} />}
        onSave={(details) => {
          createExercise(db, { ...details, photoPath: photoPath ?? undefined });
          router.back();
        }}
      />
    </>
  );
}
