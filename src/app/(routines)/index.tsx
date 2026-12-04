import { Link, Stack, useFocusEffect, useRouter, useTheme } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useRunningWorkout } from '@/components/use-running-workout';
import { listRoutines, type SharedWorkoutState, useDatabase } from '@/core';

function entryCount(count: number) {
  if (count === 0) return 'No Entries';
  return count === 1 ? '1 Entry' : `${count} Entries`;
}

export default function RoutinesScreen() {
  const db = useDatabase();
  const router = useRouter();
  const { colors } = useTheme();
  const [routines, setRoutines] = useState<ReturnType<typeof listRoutines>>([]);
  const { workout } = useRunningWorkout();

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
        ListHeaderComponent={workout ? <RunningWorkout workout={workout} /> : undefined}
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

function RunningWorkout({ workout }: { workout: SharedWorkoutState }) {
  const router = useRouter();
  const { colors } = useTheme();
  const entry = workout.entries[workout.position];
  return (
    <Pressable
      style={[styles.workout, { backgroundColor: colors.primary }]}
      accessibilityRole="button"
      onPress={() => router.push('/workout')}
    >
      <View style={styles.workoutDetails}>
        <Text style={styles.workoutLabel}>Workout running</Text>
        <Text style={styles.workoutName} numberOfLines={1}>
          {workout.routineName}
        </Text>
        <Text style={styles.workoutEntry} numberOfLines={1}>
          {workout.position + 1} of {workout.entries.length} · {entry.exerciseName}
        </Text>
      </View>
      <SymbolView name="chevron.right" size={17} tintColor="white" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  workout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    margin: 16,
    padding: 16,
    borderRadius: 14,
  },
  workoutDetails: { flex: 1, gap: 2 },
  workoutLabel: { color: 'white', fontSize: 13, fontWeight: '600', opacity: 0.8 },
  workoutName: { color: 'white', fontSize: 20, fontWeight: '700' },
  workoutEntry: { color: 'white', fontSize: 15, opacity: 0.9 },
  row: { paddingHorizontal: 20, paddingVertical: 12, gap: 2 },
  name: { fontSize: 17 },
  count: { fontSize: 15, opacity: 0.6 },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 20 },
  empty: { textAlign: 'center', marginTop: 48, paddingHorizontal: 32, opacity: 0.6, fontSize: 15 },
});
