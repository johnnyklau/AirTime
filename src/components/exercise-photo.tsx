import { launchImageLibraryAsync } from 'expo-image-picker';
import { useTheme } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { NotEnoughSpaceError } from '@/core';
import { mediaUri, storePickedPhoto } from '@/media/media-files';

type Props = {
  /** Relative to the app's document folder, or `null` for no photo. */
  photoPath: string | null;
  onChange: (photoPath: string | null) => void;
};

/** Shows an Exercise's photo with Replace and Remove, or an Add Photo button when it has none. */
export function ExercisePhoto({ photoPath, onChange }: Props) {
  const { colors } = useTheme();
  const [picking, setPicking] = useState(false);

  async function pickPhoto() {
    setPicking(true);
    try {
      const result = await launchImageLibraryAsync({ mediaTypes: ['images'] });
      if (result.canceled) return;
      onChange(await storePickedPhoto(result.assets[0].uri));
    } catch (error) {
      if (error instanceof NotEnoughSpaceError) {
        Alert.alert('Not enough space', 'Free up some space on your iPhone, then add the photo again.');
      } else {
        Alert.alert(
          'AirTime could not add this photo',
          error instanceof Error ? error.message : String(error),
        );
      }
    } finally {
      setPicking(false);
    }
  }

  if (picking) return <ActivityIndicator style={styles.photo} />;
  if (!photoPath) {
    return (
      <Pressable style={[styles.add, { borderColor: colors.border }]} onPress={pickPhoto}>
        <Text style={[styles.action, { color: colors.primary }]}>Add Photo</Text>
      </Pressable>
    );
  }
  return (
    <View>
      <Image
        source={{ uri: mediaUri(photoPath) }}
        style={[styles.photo, { backgroundColor: colors.card }]}
        resizeMode="contain"
        accessibilityLabel="Exercise photo"
      />
      <View style={styles.actions}>
        <Pressable onPress={pickPhoto}>
          <Text style={[styles.action, { color: colors.primary }]}>Replace Photo</Text>
        </Pressable>
        <Pressable onPress={() => onChange(null)}>
          <Text style={[styles.action, styles.remove]}>Remove Photo</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: 380, borderRadius: 12 },
  add: {
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderStyle: 'dashed',
  },
  actions: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 },
  action: { fontSize: 17 },
  remove: { color: 'rgb(255, 59, 48)' },
});
