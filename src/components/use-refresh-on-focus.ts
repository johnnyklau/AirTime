import { useFocusEffect } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

/**
 * Calls `refresh` when the screen gains focus and when the app returns to the foreground, which is
 * when taps on the lock screen may have moved or ended the Workout.
 */
export function useRefreshOnFocus(refresh: () => void) {
  useFocusEffect(refresh);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => subscription.remove();
  }, [refresh]);
}
