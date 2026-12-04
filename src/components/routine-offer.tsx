import { Stack, useTheme } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  addEntries,
  createRoutine,
  type Exercise,
  listRoutines,
  parseRoutineName,
  type RoutineId,
  useDatabase,
} from '@/core';

type Props = { exercises: readonly Exercise[]; onDone: () => void };

/** Offers to add the Exercises to a new or existing Routine, one Entry each, in the order given. */
export function RoutineOffer({ exercises, onDone }: Props) {
  const db = useDatabase();
  const { colors } = useTheme();
  const [routines] = useState(() => listRoutines(db));
  const [nameText, setNameText] = useState('');
  const name = parseRoutineName(nameText);
  const exerciseIds = exercises.map((exercise) => exercise.id);

  function addToNewRoutine() {
    if (!name) return;
    createRoutine(db, { name, exerciseIds });
    onDone();
  }

  function addTo(routineId: RoutineId) {
    addEntries(db, routineId, exerciseIds);
    onDone();
  }

  const text = { color: colors.text };
  return (
    <>
      <Stack.Screen options={{ title: 'Add to a Routine' }} />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button onPress={onDone}>Skip</Stack.Toolbar.Button>
      </Stack.Toolbar>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[styles.hint, text]}>
          Add {exercises.length === 1 ? 'the Exercise' : `the ${exercises.length} Exercises`} you
          marked to a Routine, in this order? Skip to keep them only in Exercises.
        </Text>
        {exercises.map((exercise, index) => (
          <Text key={exercise.id} style={[styles.exercise, text]} numberOfLines={1}>
            {index + 1}. {exercise.name}
          </Text>
        ))}

        <Text style={[styles.label, text]}>New Routine</Text>
        <TextInput
          style={[styles.input, text, { backgroundColor: colors.card, borderColor: colors.border }]}
          value={nameText}
          onChangeText={setNameText}
          placeholder="Routine name"
          returnKeyType="done"
          onSubmitEditing={addToNewRoutine}
        />
        <Pressable
          style={[styles.button, { backgroundColor: colors.primary, opacity: name ? 1 : 0.4 }]}
          disabled={!name}
          onPress={addToNewRoutine}
        >
          <Text style={styles.buttonText}>Create Routine</Text>
        </Pressable>

        {routines.length > 0 && <Text style={[styles.label, text]}>Existing Routine</Text>}
        {routines.map((routine) => (
          <Pressable
            key={routine.id}
            style={[styles.routine, { backgroundColor: colors.card }]}
            accessibilityRole="button"
            accessibilityLabel={`Add to ${routine.name}`}
            onPress={() => addTo(routine.id)}
          >
            <Text style={[styles.routineName, text]} numberOfLines={1}>
              {routine.name}
            </Text>
            <View style={styles.spacer} />
            <Text style={[styles.add, { color: colors.primary }]}>Add</Text>
          </Pressable>
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 8 },
  hint: { fontSize: 15, opacity: 0.7, marginBottom: 4 },
  exercise: { fontSize: 17 },
  label: { fontSize: 13, opacity: 0.6, textTransform: 'uppercase', marginTop: 20 },
  input: { fontSize: 17, borderWidth: StyleSheet.hairlineWidth, borderRadius: 10, padding: 12 },
  button: { borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  buttonText: { fontSize: 17, fontWeight: '600', color: 'white' },
  routine: { flexDirection: 'row', alignItems: 'center', borderRadius: 10, padding: 14 },
  routineName: { fontSize: 17, flexShrink: 1 },
  spacer: { flex: 1 },
  add: { fontSize: 17, fontWeight: '600', marginLeft: 12 },
});
