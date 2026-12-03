import { Link, Stack, useFocusEffect, useRouter, useTheme } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { type Exercise, listExercises, useDatabase } from '@/core';

export default function ExercisesScreen() {
  const db = useDatabase();
  const router = useRouter();
  const { colors } = useTheme();
  const [search, setSearch] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);

  useFocusEffect(
    useCallback(() => {
      setExercises(listExercises(db, search));
    }, [db, search]),
  );

  return (
    <>
      <Stack.SearchBar
        placeholder="Search Exercises"
        hideWhenScrolling={false}
        onChangeText={(event) => setSearch(event.nativeEvent.text)}
      />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon="plus"
          accessibilityLabel="New Exercise"
          onPress={() => router.push('/exercises/new')}
        />
      </Stack.Toolbar>
      <FlatList
        style={{ backgroundColor: colors.background }}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        data={exercises}
        keyExtractor={(exercise) => String(exercise.id)}
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
        )}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: colors.text }]}>
            {search.trim()
              ? `No Exercises match “${search.trim()}”.`
              : 'No Exercises yet. Tap + to add one.'}
          </Text>
        }
        renderItem={({ item }) => (
          <Link href={{ pathname: '/exercises/[id]', params: { id: item.id } }} asChild>
            <Pressable style={styles.row}>
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                {item.name}
              </Text>
              {item.notes ? (
                <Text style={[styles.notes, { color: colors.text }]} numberOfLines={1}>
                  {item.notes}
                </Text>
              ) : null}
            </Pressable>
          </Link>
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 20, paddingVertical: 12, gap: 2 },
  name: { fontSize: 17 },
  notes: { fontSize: 15, opacity: 0.6 },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 20 },
  empty: { textAlign: 'center', marginTop: 48, paddingHorizontal: 32, opacity: 0.6, fontSize: 15 },
});
