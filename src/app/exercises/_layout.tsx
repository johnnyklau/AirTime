import { Stack } from 'expo-router';

export default function ExercisesLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Exercises', headerLargeTitle: true }} />
      <Stack.Screen name="new" options={{ title: 'New Exercise', presentation: 'modal' }} />
      <Stack.Screen name="[id]" options={{ title: 'Edit Exercise' }} />
    </Stack>
  );
}
