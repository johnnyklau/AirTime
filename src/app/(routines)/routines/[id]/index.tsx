import { uuid } from 'expo';
import { Link, Stack, useFocusEffect, useLocalSearchParams, useRouter, useTheme } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { describeTargets } from '@/components/describe-targets';
import {
  getRoutine,
  moveEntry,
  parseRoutineId,
  reconcileWorkout,
  startWorkout,
  stopWorkout,
  useDatabase,
} from '@/core';
import { workoutStateStore } from '@modules/workout-position';

export default function RoutineScreen() {
  const db = useDatabase();
  const router = useRouter();
  const { colors } = useTheme();
  const { id: idText } = useLocalSearchParams<{ id: string }>();
  const id = parseRoutineId(idText);
  const [routine, setRoutine] = useState(() => (id ? getRoutine(db, id) : undefined));
  const reload = useCallback(() => setRoutine(id ? getRoutine(db, id) : undefined), [db, id]);

  useFocusEffect(reload);

  if (!routine) {
    return (
      <Text style={[styles.empty, { color: colors.text }]}>This Routine no longer exists.</Text>
    );
  }
  const params = { id: routine.id };
  const { name } = routine;
  const last = routine.entries.length - 1;

  function start() {
    const result = startWorkout(db, workoutStateStore, params.id, {
      workoutId: uuid.v4(),
      now: new Date(),
    });
    if (result === 'routine-has-no-entries') {
      Alert.alert('This Routine has no Entries', 'Add an Exercise before you start a Workout.');
    } else if (result === 'another-workout-running') {
      const running = reconcileWorkout(db, workoutStateStore, new Date())?.routineName;
      Alert.alert('A Workout is running', `Stop “${running}” and start “${name}”?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Stop and Start',
          style: 'destructive',
          onPress: () => {
            stopWorkout(db, workoutStateStore, new Date());
            start();
          },
        },
      ]);
    } else if (result !== 'routine-not-found') {
      router.push('/workout');
    }
  }

  return (
    <>
      <Stack.Title>{routine.name}</Stack.Title>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button icon="play.fill" accessibilityLabel="Start Workout" onPress={start} />
        <Stack.Toolbar.Button
          icon="pencil"
          accessibilityLabel="Rename or delete Routine"
          onPress={() => router.push({ pathname: '/routines/[id]/edit', params })}
        />
        <Stack.Toolbar.Button
          icon="plus"
          accessibilityLabel="Add Exercises"
          onPress={() => router.push({ pathname: '/routines/[id]/add', params })}
        />
      </Stack.Toolbar>
      <FlatList
        style={{ backgroundColor: colors.background }}
        contentInsetAdjustmentBehavior="automatic"
        data={routine.entries}
        keyExtractor={(entry) => String(entry.id)}
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
        )}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: colors.text }]}>
            No Entries yet. Tap + to add Exercises.
          </Text>
        }
        renderItem={({ item, index }) => {
          const targets = describeTargets(item.targets);
          const move = (toIndex: number) => {
            moveEntry(db, item.id, toIndex);
            reload();
          };
          return (
            <View style={styles.row}>
              <Link href={{ pathname: '/entries/[id]', params: { id: item.id } }} asChild>
                <Pressable style={styles.entry}>
                  <Text style={[styles.position, { color: colors.text }]}>{index + 1}</Text>
                  <View style={styles.details}>
                    <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                      {item.exerciseName}
                    </Text>
                    {targets ? (
                      <Text style={[styles.targets, { color: colors.text }]}>{targets}</Text>
                    ) : null}
                  </View>
                </Pressable>
              </Link>
              <MoveButton
                symbol="chevron.up"
                label={`Move ${item.exerciseName} up`}
                disabled={index === 0}
                onPress={() => move(index - 1)}
              />
              <MoveButton
                symbol="chevron.down"
                label={`Move ${item.exerciseName} down`}
                disabled={index === last}
                onPress={() => move(index + 1)}
              />
            </View>
          );
        }}
      />
    </>
  );
}

type MoveButtonProps = {
  symbol: 'chevron.up' | 'chevron.down';
  label: string;
  disabled: boolean;
  onPress: () => void;
};

function MoveButton({ symbol, label, disabled, onPress }: MoveButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      style={[styles.move, disabled && styles.disabled]}
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
    >
      <SymbolView name={symbol} size={18} tintColor={colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: 8 },
  entry: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  position: { width: 36, textAlign: 'right', fontSize: 15, opacity: 0.5, fontVariant: ['tabular-nums'] },
  details: { flex: 1, gap: 2 },
  name: { fontSize: 17 },
  targets: { fontSize: 15, opacity: 0.6 },
  move: { padding: 10 },
  disabled: { opacity: 0.25 },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 48 },
  empty: { textAlign: 'center', marginTop: 48, paddingHorizontal: 32, opacity: 0.6, fontSize: 15 },
});
