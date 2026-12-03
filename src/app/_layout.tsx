import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { useColorScheme } from 'react-native';

import { DatabaseProvider } from '@/database/database-provider';

export default function RootLayout() {
  const scheme = useColorScheme();
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <DatabaseProvider>
        <NativeTabs>
          <NativeTabs.Trigger name="(routines)">
            <NativeTabs.Trigger.Label>Routines</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon sf="list.bullet" />
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="exercises">
            <NativeTabs.Trigger.Label>Exercises</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon sf="figure.strengthtraining.traditional" />
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="videos">
            <NativeTabs.Trigger.Label>Videos</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon sf="film" />
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="history">
            <NativeTabs.Trigger.Label>History</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon sf="clock.arrow.circlepath" />
          </NativeTabs.Trigger>
        </NativeTabs>
      </DatabaseProvider>
    </ThemeProvider>
  );
}
