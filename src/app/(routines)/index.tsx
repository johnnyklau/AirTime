import { Link, Stack, useFocusEffect, useRouter, useTheme } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { listRoutines, useDatabase } from '@/core';

function entryCount(count: number) {
  if (count === 0) return 'No Entries';
  return count === 1 ? '1 Entry' : `${count} Entries`;
}

export default function RoutinesScreen() {
  const db = useDatabase();
  const router = useRouter();
  const { colors } = useTheme();
  const [routines, setRoutines] = useState<ReturnType<typeof listRoutines>>([]);

  useFocusEffect(
    useCallback(() => {
      setRoutines(listRoutines(db));
    }, [db]),
  );

  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon="plus"
          accessibilityLabel="New Routine"
          onPress={() => router.push('/routines/new')}
        />
      </Stack.Toolbar>
      <FlatList
        style={{ backgroundColor: colors.background }}
        contentInsetAdjustmentBehavior="automatic"
        data={routines}
        keyExtractor={(routine) => String(routine.id)}
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
        )}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: colors.text }]}>
            No Routines yet. Tap + to create one.
          </Text>
        }
        renderItem={({ item }) => (
          <Link href={{ pathname: '/routines/[id]', params: { id: item.id } }} asChild>
            <Pressable style={styles.row}>
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={[styles.count, { color: colors.text }]}>
                {entryCount(item.entryCount)}
              </Text>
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
  count: { fontSize: 15, opacity: 0.6 },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 20 },
  empty: { textAlign: 'center', marginTop: 48, paddingHorizontal: 32, opacity: 0.6, fontSize: 15 },
});
