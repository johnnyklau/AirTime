import { Stack, useRouter, useTheme } from 'expo-router';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ClipPlayer } from '@/components/clip-player';
import { describeTargets } from '@/components/describe-targets';
import { useRunningWorkout } from '@/components/use-running-workout';
import { getExerciseClip, getExercisePhoto, stopWorkout, useDatabase } from '@/core';
import { mediaUri } from '@/media/media-files';
import { next, previous, workoutStateStore } from '@modules/workout-position';

export default function WorkoutScreen() {
  const db = useDatabase();
  const router = useRouter();
  const { colors } = useTheme();
  const { workout, reload } = useRunningWorkout();

  if (!workout) {
    return <Text style={[styles.empty, { color: colors.text }]}>No Workout is running.</Text>;
  }
  const index = workout.position;
  const total = workout.entries.length;
  const entry = workout.entries[index];
  const targets = describeTargets(entry.targets);
  const clip = getExerciseClip(db, entry.exerciseId);
  const photo = getExercisePhoto(db, entry.exerciseId);

  function confirmStop() {
    Alert.alert('Stop this Workout?', `You are on Entry ${index + 1} of ${total}.`, [
      { text: 'Keep going', style: 'cancel' },
      {
        text: 'Stop',
        style: 'destructive',
        onPress: () => {
          stopWorkout(db, workoutStateStore, new Date());
          router.back();
        },
      },
    ]);
  }

  function goNext() {
    const finished = next()?.finished;
    reload();
    if (finished) router.back();
  }

  function goPrevious() {
    previous();
    reload();
  }

  return (
    <>
      <Stack.Title>{workout.routineName}</Stack.Title>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button onPress={confirmStop}>Stop</Stack.Toolbar.Button>
      </Stack.Toolbar>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
      >
        <Text style={[styles.position, { color: colors.text }]}>
          {index + 1} of {total}
        </Text>
        <Text style={[styles.name, { color: colors.text }]}>{entry.exerciseName}</Text>
        {targets ? <Text style={[styles.targets, { color: colors.text }]}>{targets}</Text> : null}
        {clip ? <ClipPlayer key={entry.exerciseId} clip={clip} /> : null}
        {photo ? (
          <Image
            source={{ uri: mediaUri(photo) }}
            style={[styles.photo, { backgroundColor: colors.card }]}
            resizeMode="contain"
            accessibilityLabel={`Photo of ${entry.exerciseName}`}
          />
        ) : null}
        <View style={styles.controls}>
          <Pressable
            style={[
              styles.button,
              { backgroundColor: colors.card },
              index === 0 && styles.disabled,
            ]}
            accessibilityRole="button"
            disabled={index === 0}
            onPress={goPrevious}
          >
            <Text style={[styles.buttonText, { color: colors.primary }]}>Previous</Text>
          </Pressable>
          <Pressable
            style={[styles.button, { backgroundColor: colors.primary }]}
            accessibilityRole="button"
            onPress={goNext}
          >
            <Text style={[styles.buttonText, styles.nextText]}>
              {index === total - 1 ? 'Finish' : 'Next'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  empty: { textAlign: 'center', marginTop: 48, opacity: 0.6, fontSize: 15 },
  content: { padding: 20, gap: 8 },
  position: { fontSize: 15, opacity: 0.6, fontVariant: ['tabular-nums'] },
  name: { fontSize: 28, fontWeight: '700' },
  targets: { fontSize: 20, opacity: 0.8, marginBottom: 8 },
  photo: { width: '100%', height: 380, borderRadius: 12 },
  controls: { flexDirection: 'row', gap: 12, marginTop: 16 },
  button: { flex: 1, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  buttonText: { fontSize: 17, fontWeight: '600' },
  nextText: { color: 'white' },
  disabled: { opacity: 0.4 },
});
