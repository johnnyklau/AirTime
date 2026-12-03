import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { useDatabase } from '@/core';
import { DatabaseProvider } from '@/database/database-provider';
import { deleteUnreferencedMedia } from '@/media/media-files';

export default function RootLayout() {
  const scheme = useColorScheme();
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <DatabaseProvider>
        <DeleteUnreferencedMedia />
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

function DeleteUnreferencedMedia() {
  const db = useDatabase();
  useEffect(() => deleteUnreferencedMedia(db), [db]);
  return null;
}
