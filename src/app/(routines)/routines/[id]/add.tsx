import { Stack, useLocalSearchParams, useRouter, useTheme } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { addEntry, type ExerciseId, listExercises, parseRoutineId, useDatabase } from '@/core';

/** Each tap adds the Exercise as a new last Entry, so tapping twice adds it twice. */
export default function AddExercisesScreen() {
  const db = useDatabase();
  const router = useRouter();
  const { colors } = useTheme();
  const { id: idText } = useLocalSearchParams<{ id: string }>();
  const routineId = parseRoutineId(idText);
  const [search, setSearch] = useState('');
  const [added, setAdded] = useState<ReadonlyMap<ExerciseId, number>>(new Map());
  const exercises = listExercises(db, search);

  function add(exerciseId: ExerciseId) {
    if (!routineId) return;
    addEntry(db, routineId, exerciseId);
    setAdded((counts) => new Map(counts).set(exerciseId, (counts.get(exerciseId) ?? 0) + 1));
  }

  return (
    <>
      <Stack.SearchBar
        placeholder="Search Exercises"
        hideWhenScrolling={false}
        onChangeText={(event) => setSearch(event.nativeEvent.text)}
      />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button variant="done" onPress={() => router.back()}>
          Done
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <FlatList
        style={{ backgroundColor: colors.background }}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        data={exercises}
        keyExtractor={(exercise) => String(exercise.id)}
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
        )}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: colors.text }]}>
            {search.trim()
              ? `No Exercises match “${search.trim()}”.`
              : 'No Exercises yet. Create them in the Exercises tab.'}
          </Text>
        }
        renderItem={({ item }) => {
          const count = added.get(item.id);
          return (
            <Pressable
              style={styles.row}
              accessibilityRole="button"
              accessibilityLabel={`Add ${item.name}`}
              onPress={() => add(item.id)}
            >
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                {item.name}
              </Text>
              {count ? (
                <Text style={[styles.added, { color: colors.primary }]}>
                  {count === 1 ? 'Added' : `Added ${count}×`}
                </Text>
              ) : null}
            </Pressable>
          );
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14 },
  name: { flex: 1, fontSize: 17 },
  added: { fontSize: 15 },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 20 },
  empty: { textAlign: 'center', marginTop: 48, paddingHorizontal: 32, opacity: 0.6, fontSize: 15 },
});
