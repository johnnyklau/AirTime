import { Stack, useTheme } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput } from 'react-native';

import { parseRoutineName, type RoutineName } from '@/core';

type Props = {
  initialName?: string;
  onSave: (name: RoutineName) => void;
  children?: ReactNode;
};

export function RoutineForm({ initialName = '', onSave, children }: Props) {
  const { colors } = useTheme();
  const [nameText, setNameText] = useState(initialName);
  const name = parseRoutineName(nameText);
  const save = () => {
    if (name) onSave(name);
  };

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
        <Text style={[styles.label, { color: colors.text }]}>Name</Text>
        <TextInput
          style={[
            styles.input,
            { color: colors.text, backgroundColor: colors.card, borderColor: colors.border },
          ]}
          value={nameText}
          onChangeText={setNameText}
          placeholder="Routine name"
          autoFocus={!initialName}
          returnKeyType="done"
          onSubmitEditing={save}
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
});
