import { Stack } from 'expo-router';

export default function RoutinesLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Routines', headerLargeTitle: true }} />
      <Stack.Screen name="routines/new" options={{ title: 'New Routine', presentation: 'modal' }} />
      <Stack.Screen name="routines/[id]/index" options={{ title: 'Routine' }} />
      <Stack.Screen name="routines/[id]/edit" options={{ title: 'Edit Routine' }} />
      <Stack.Screen
        name="routines/[id]/add"
        options={{ title: 'Add Exercises', presentation: 'modal' }}
      />
      <Stack.Screen name="entries/[id]" options={{ title: 'Entry' }} />
      <Stack.Screen name="workout" options={{ title: 'Workout' }} />
    </Stack>
  );
}
