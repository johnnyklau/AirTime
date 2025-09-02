import { Stack } from 'expo-router';

export default function RoutinesLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: 'Routine Library',
          headerShown: false
        }}
      />
      <Stack.Screen
        name="[id]"
        options={{
          title: 'Routine',

          headerShown: false
        }}
      />
      <Stack.Screen
        name="_create"
        options={{
          title: 'Add Routine',
          presentation: 'modal'
        }}
      />
    </Stack>
  );
}