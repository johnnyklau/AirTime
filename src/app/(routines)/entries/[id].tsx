import { Stack, useLocalSearchParams, useRouter, useTheme } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { getEntry, parseEntryId, parseTarget, removeEntry, setTargets, useDatabase } from '@/core';

const fields = [
  { key: 'sets', label: 'Sets' },
  { key: 'reps', label: 'Reps' },
  { key: 'holdSeconds', label: 'Hold (seconds)' },
] as const;

type Field = (typeof fields)[number]['key'];

export default function EntryScreen() {
  const db = useDatabase();
  const router = useRouter();
  const { colors } = useTheme();
  const { id: idText } = useLocalSearchParams<{ id: string }>();
  const [entry] = useState(() => {
    const id = parseEntryId(idText);
    return id ? getEntry(db, id) : undefined;
  });
  const [text, setText] = useState<Record<Field, string>>(() => ({
    sets: String(entry?.targets.sets ?? ''),
    reps: String(entry?.targets.reps ?? ''),
    holdSeconds: String(entry?.targets.holdSeconds ?? ''),
  }));

  if (!entry) {
    return (
      <Text style={[styles.missing, { color: colors.text }]}>This Entry no longer exists.</Text>
    );
  }
  const { id } = entry;

  const sets = parseTarget(text.sets);
  const reps = parseTarget(text.reps);
  const holdSeconds = parseTarget(text.holdSeconds);
  const parsed = { sets, reps, holdSeconds };

  function save() {
    if (sets === undefined || reps === undefined || holdSeconds === undefined) return;
    setTargets(db, id, { sets, reps, holdSeconds });
    router.back();
  }

  return (
    <>
      <Stack.Title>{entry.exerciseName}</Stack.Title>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          variant="done"
          disabled={Object.values(parsed).includes(undefined)}
          onPress={save}
        >
          Save
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[styles.hint, { color: colors.text }]}>
          Each Target is optional. Leave it empty if you go by feel.
        </Text>
        {fields.map(({ key, label }) => {
          const invalid = parsed[key] === undefined;
          return (
            <View key={key} style={styles.field}>
              <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: colors.card,
                    borderColor: invalid ? 'rgb(255, 59, 48)' : colors.border,
                  },
                ]}
                value={text[key]}
                onChangeText={(value) => setText((current) => ({ ...current, [key]: value }))}
                placeholder="None"
                keyboardType="number-pad"
                accessibilityLabel={label}
              />
            </View>
          );
        })}
        <Pressable
          style={styles.remove}
          onPress={() => {
            removeEntry(db, id);
            router.back();
          }}
        >
          <Text style={styles.removeText}>Remove from Routine</Text>
        </Pressable>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  missing: { textAlign: 'center', marginTop: 48, opacity: 0.6 },
  content: { padding: 20, gap: 8 },
  hint: { fontSize: 15, opacity: 0.6 },
  field: { gap: 8, marginTop: 12 },
  label: { fontSize: 13, opacity: 0.6, textTransform: 'uppercase' },
  input: { fontSize: 17, borderWidth: StyleSheet.hairlineWidth, borderRadius: 10, padding: 12 },
  remove: { marginTop: 32, paddingVertical: 12, alignItems: 'center' },
  removeText: { color: 'rgb(255, 59, 48)', fontSize: 17 },
});
