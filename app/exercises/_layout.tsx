import { Stack } from 'expo-router';


export default function ExercisesLayout() {
  return (
    <Stack>
      <Stack.Screen 
        name="index" 
        options={{ 
          title: 'Exercise Library',
          headerShown: false
        }} 
      />
      <Stack.Screen 
        name="[id]" 
        options={{ title: 'Exercise',
          headerShown: false}} 
      />
      <Stack.Screen 
        name="_create" 
        options={{ 
          title: 'Add Exercise',
          presentation: 'modal'
        }} 
      />
    </Stack>
  );
}