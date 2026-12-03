import { Stack, useRouter } from 'expo-router';

import { RoutineForm } from '@/components/routine-form';
import { createRoutine, useDatabase } from '@/core';

export default function NewRoutineScreen() {
  const db = useDatabase();
  const router = useRouter();
  return (
    <>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button onPress={() => router.back()}>Cancel</Stack.Toolbar.Button>
      </Stack.Toolbar>
      <RoutineForm
        onSave={(name) => {
          const { id } = createRoutine(db, { name });
          router.replace({ pathname: '/routines/[id]', params: { id } });
        }}
      />
    </>
  );
}
