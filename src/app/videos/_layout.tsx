import { Stack } from 'expo-router';

export default function VideosLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Videos', headerLargeTitle: true }} />
      <Stack.Screen name="[id]" options={{ title: 'Mark Clips' }} />
      <Stack.Screen name="clips/[id]" options={{ title: 'Change Clip' }} />
    </Stack>
  );
}
