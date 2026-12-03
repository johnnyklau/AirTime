import { useLocalSearchParams, useRouter, useTheme } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';

import { ClipPlayer } from '@/components/clip-player';
import { ExerciseForm } from '@/components/exercise-form';
import {
  deleteExercise,
  editExercise,
  getExercise,
  getExerciseClip,
  parseExerciseId,
  useDatabase,
} from '@/core';

export default function EditExerciseScreen() {
  const db = useDatabase();
  const router = useRouter();
  const { colors } = useTheme();
  const { id: idText } = useLocalSearchParams<{ id: string }>();
  const [{ exercise, clip }] = useState(() => {
    const id = parseExerciseId(idText);
    return id ? { exercise: getExercise(db, id), clip: getExerciseClip(db, id) } : {};
  });

  if (!exercise) {
    return (
      <Text style={[styles.missing, { color: colors.text }]}>This Exercise no longer exists.</Text>
    );
  }
  const { id, name } = exercise;

  function confirmDelete() {
    Alert.alert(`Delete “${name}”?`, 'This cannot be undone.', [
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
      media={clip && <ClipPlayer clip={clip} />}
      onSave={(details) => {
        editExercise(db, id, details);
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
