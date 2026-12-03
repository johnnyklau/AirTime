import {
  launchImageLibraryAsync,
  UIImagePickerPreferredAssetRepresentationMode,
} from 'expo-image-picker';
import { Stack, useRouter, useTheme } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { addSourceVideo, useDatabase } from '@/core';
import { NotEnoughSpaceError, storePickedVideo } from '@/media/media-files';

export default function VideosScreen() {
  const db = useDatabase();
  const router = useRouter();
  const { colors } = useTheme();
  const [adding, setAdding] = useState(false);

  async function addVideo() {
    setAdding(true);
    try {
      const result = await launchImageLibraryAsync({
        mediaTypes: ['videos'],
        preferredAssetRepresentationMode: UIImagePickerPreferredAssetRepresentationMode.Current,
      });
      if (result.canceled) return;
      const [picked] = result.assets;
      if (!picked.duration) {
        Alert.alert('AirTime could not read this video', 'Pick another video and try again.');
        return;
      }
      const relativePath = await storePickedVideo(picked.uri);
      const video = addSourceVideo(db, { relativePath, lengthMs: picked.duration });
      router.push({ pathname: '/videos/[id]', params: { id: video.id } });
    } catch (error) {
      if (error instanceof NotEnoughSpaceError) {
        Alert.alert(
          'Not enough space',
          `This video needs ${megabytes(error.neededBytes)}, and your iPhone has ${megabytes(error.freeBytes)} free. Free up some space, then add it again.`,
        );
      } else {
        Alert.alert(
          'AirTime could not add this video',
          error instanceof Error ? error.message : String(error),
        );
      }
    } finally {
      setAdding(false);
    }
  }

  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon="plus"
          accessibilityLabel="Add a video from Photos"
          disabled={adding}
          onPress={addVideo}
        />
      </Stack.Toolbar>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {adding ? (
          <ActivityIndicator />
        ) : (
          <>
            <Text style={[styles.message, { color: colors.text }]}>
              Add a video from Photos, then mark each Exercise in it as a Clip.
            </Text>
            <Pressable style={styles.button} onPress={addVideo}>
              <Text style={[styles.buttonText, { color: colors.primary }]}>
                Add a video from Photos
              </Text>
            </Pressable>
          </>
        )}
      </View>
    </>
  );
}

function megabytes(bytes: number): string {
  return `${Math.ceil(bytes / 1_000_000)} MB`;
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  message: { textAlign: 'center', fontSize: 15, opacity: 0.6 },
  button: { paddingVertical: 12, paddingHorizontal: 16 },
  buttonText: { fontSize: 17 },
});
