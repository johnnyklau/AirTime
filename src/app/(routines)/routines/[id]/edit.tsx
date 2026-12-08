import { useLocalSearchParams, useRouter, useTheme } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';

import { RoutineForm } from '@/components/routine-form';
import { deleteRoutine, getRoutine, parseRoutineId, renameRoutine, useDatabase } from '@/core';
import { workoutStateStore } from '@modules/workout-position';

export default function EditRoutineScreen() {
  const db = useDatabase();
  const router = useRouter();
  const { colors } = useTheme();
  const { id: idText } = useLocalSearchParams<{ id: string }>();
  const [routine] = useState(() => {
    const id = parseRoutineId(idText);
    return id ? getRoutine(db, id) : undefined;
  });

  if (!routine) {
    return (
      <Text style={[styles.missing, { color: colors.text }]}>This Routine no longer exists.</Text>
    );
  }
  const { id, name } = routine;

  function confirmDelete() {
    Alert.alert(`Delete “${name}”?`, 'Its Exercises stay in your library. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteRoutine(db, workoutStateStore, id);
          router.dismissAll();
        },
      },
    ]);
  }

  return (
    <RoutineForm
      initialName={name}
      onSave={(newName) => {
        renameRoutine(db, workoutStateStore, id, newName);
        router.back();
      }}
    >
      <Pressable style={styles.delete} onPress={confirmDelete}>
        <Text style={styles.deleteText}>Delete Routine</Text>
      </Pressable>
    </RoutineForm>
  );
}

const styles = StyleSheet.create({
  missing: { textAlign: 'center', marginTop: 48, opacity: 0.6 },
  delete: { marginTop: 32, paddingVertical: 12, alignItems: 'center' },
  deleteText: { color: 'rgb(255, 59, 48)', fontSize: 17 },
});
