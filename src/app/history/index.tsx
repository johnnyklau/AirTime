import { useTheme } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { useRefreshOnFocus } from '@/components/use-refresh-on-focus';
import { type HistoryRecord, listHistory, reconcileWorkout, useDatabase } from '@/core';
import { workoutStateStore } from '@modules/workout-position';

const dateFormat: Intl.DateTimeFormatOptions = {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
};

function describeRecord({ entriesReached, entriesTotal, outcome }: HistoryRecord) {
  const entries = entriesTotal === 1 ? 'Entry' : 'Entries';
  const ending = outcome === 'finished' ? 'Finished' : 'Stopped early';
  return `${entriesReached} of ${entriesTotal} ${entries} · ${ending}`;
}

export default function HistoryScreen() {
  const db = useDatabase();
  const { colors } = useTheme();
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const reload = useCallback(() => {
    reconcileWorkout(db, workoutStateStore, new Date());
    setRecords(listHistory(db));
  }, [db]);

  useRefreshOnFocus(reload);

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentInsetAdjustmentBehavior="automatic"
      data={records}
      keyExtractor={(record) => record.workoutId}
      ItemSeparatorComponent={() => (
        <View style={[styles.separator, { backgroundColor: colors.border }]} />
      )}
      ListEmptyComponent={
        <Text style={[styles.empty, { color: colors.text }]}>
          No Workouts yet. Each Workout appears here when it ends.
        </Text>
      }
      renderItem={({ item }) => (
        <View style={styles.row}>
          <Text style={[styles.date, { color: colors.text }]}>
            {item.startedAt.toLocaleString(undefined, dateFormat)}
          </Text>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
            {item.routineName}
          </Text>
          <Text style={[styles.outcome, { color: colors.text }]}>{describeRecord(item)}</Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 20, paddingVertical: 12, gap: 2 },
  date: { fontSize: 13, opacity: 0.6 },
  name: { fontSize: 17 },
  outcome: { fontSize: 15, opacity: 0.6, fontVariant: ['tabular-nums'] },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 20 },
  empty: { textAlign: 'center', marginTop: 48, paddingHorizontal: 32, opacity: 0.6, fontSize: 15 },
});
