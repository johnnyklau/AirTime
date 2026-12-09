import { useLocalSearchParams, useRouter, useTheme } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';

import { ClipPlayer } from '@/components/clip-player';
import { ExerciseForm } from '@/components/exercise-form';
import { ExercisePhoto } from '@/components/exercise-photo';
import {
  deleteExercise,
  editExercise,
  getExercise,
  listRoutinesUsingExercise,
  getExerciseClip,
  getExercisePhoto,
  parseExerciseId,
  setExercisePhoto,
  useDatabase,
} from '@/core';

export default function EditExerciseScreen() {
  const db = useDatabase();
  const router = useRouter();
  const { colors } = useTheme();
  const { id: idText } = useLocalSearchParams<{ id: string }>();
  const [{ exercise, clip, savedPhotoPath = null }] = useState(() => {
    const id = parseExerciseId(idText);
    if (!id) return {};
    return {
      exercise: getExercise(db, id),
      clip: getExerciseClip(db, id),
      savedPhotoPath: getExercisePhoto(db, id) ?? null,
    };
  });
  const [photoPath, setPhotoPath] = useState(savedPhotoPath);

  if (!exercise) {
    return (
      <Text style={[styles.missing, { color: colors.text }]}>This Exercise no longer exists.</Text>
    );
  }
  const { id, name } = exercise;

  function confirmDelete() {
    const routines = listRoutinesUsingExercise(db, id)
      .map((routine) => `“${routine.name}”`)
      .join(', ');
    const usedIn = routines ? `It will also be removed from ${routines}. ` : '';
    Alert.alert(`Delete “${name}”?`, `${usedIn}This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteExercise(db, id);
          router.back();
        },
      },
    ]);
  }

  return (
    <ExerciseForm
      initialName={name}
      initialNotes={exercise.notes}
      media={
        clip ? (
          <ClipPlayer clip={clip} />
        ) : (
          <ExercisePhoto photoPath={photoPath} onChange={setPhotoPath} />
        )
      }
      onSave={(details) => {
        editExercise(db, id, details);
        if (photoPath !== savedPhotoPath) setExercisePhoto(db, id, photoPath);
        router.back();
      }}
    >
      <Pressable style={styles.delete} onPress={confirmDelete}>
        <Text style={styles.deleteText}>Delete Exercise</Text>
      </Pressable>
    </ExerciseForm>
  );
}

const styles = StyleSheet.create({
  missing: { textAlign: 'center', marginTop: 48, opacity: 0.6 },
  delete: { marginTop: 32, paddingVertical: 12, alignItems: 'center' },
  deleteText: { color: 'rgb(255, 59, 48)', fontSize: 17 },
});
