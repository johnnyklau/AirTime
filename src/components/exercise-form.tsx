import { Stack, useTheme } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput } from 'react-native';

import { type ExerciseName, parseExerciseName } from '@/core';

type Props = {
  initialName?: string;
  initialNotes?: string;
  onSave: (details: { name: ExerciseName; notes: string }) => void;
  media?: ReactNode;
  children?: ReactNode;
};

export function ExerciseForm({
  initialName = '',
  initialNotes = '',
  onSave,
  media,
  children,
}: Props) {
  const { colors } = useTheme();
  const [nameText, setNameText] = useState(initialName);
  const [notes, setNotes] = useState(initialNotes);
  const name = parseExerciseName(nameText);
  const save = () => {
    if (name) onSave({ name, notes });
  };
  const input = [
    styles.input,
    { color: colors.text, backgroundColor: colors.card, borderColor: colors.border },
  ];

  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button variant="done" disabled={!name} onPress={save}>
          Save
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
      >
        {media}
        <Text style={[styles.label, { color: colors.text }]}>Name</Text>
        <TextInput
          style={input}
          value={nameText}
          onChangeText={setNameText}
          placeholder="Exercise name"
          autoFocus={!initialName}
          returnKeyType="done"
          onSubmitEditing={save}
        />
        <Text style={[styles.label, { color: colors.text }]}>Notes</Text>
        <TextInput
          style={[input, styles.notes]}
          value={notes}
          onChangeText={setNotes}
          placeholder="Optional"
          multiline
        />
        {children}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 8 },
  label: { fontSize: 13, opacity: 0.6, textTransform: 'uppercase', marginTop: 12 },
  input: { fontSize: 17, borderWidth: StyleSheet.hairlineWidth, borderRadius: 10, padding: 12 },
  notes: { minHeight: 120, textAlignVertical: 'top' },
});
