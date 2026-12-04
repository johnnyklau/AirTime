import { useLocalSearchParams, useRouter, useTheme } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { clipProblems } from '@/components/clip-problems';
import {
  type Exercise,
  formatClipTime,
  getClipToChange,
  getExercise,
  parseClip,
  parseExerciseId,
  setExerciseClip,
  type SourceVideo,
  useDatabase,
} from '@/core';
import { mediaUri } from '@/media/media-files';

type ClipTimes = { startMs: number; endMs: number };

export default function ChangeClipScreen() {
  const db = useDatabase();
  const { colors } = useTheme();
  const { id: idText } = useLocalSearchParams<{ id: string }>();
  const [found] = useState(() => {
    const id = parseExerciseId(idText);
    if (!id) return undefined;
    const exercise = getExercise(db, id);
    const clip = getClipToChange(db, id);
    return exercise && clip ? { exercise, ...clip } : undefined;
  });

  if (!found) {
    return <Text style={[styles.hint, { color: colors.text }]}>This Clip no longer exists.</Text>;
  }
  const { exercise, video, ...times } = found;
  return <ClipTimesEditor exercise={exercise} video={video} initialTimes={times} />;
}

function ClipTimesEditor({
  exercise,
  video,
  initialTimes,
}: {
  exercise: Exercise;
  video: SourceVideo;
  initialTimes: ClipTimes;
}) {
  const db = useDatabase();
  const router = useRouter();
  const { colors } = useTheme();
  const player = useVideoPlayer(mediaUri(video.relativePath), (created) => {
    created.currentTime = initialTimes.startMs / 1000;
  });
  const [times, setTimes] = useState(initialTimes);

  const playerTimeMs = () => Math.min(Math.round(player.currentTime * 1000), video.lengthMs);

  function save() {
    const clip = parseClip(video, times);
    if (typeof clip === 'string') {
      Alert.alert('This Clip cannot be saved', clipProblems[clip]);
      return;
    }
    if (setExerciseClip(db, exercise.id, clip) === 'exercise-has-photo') {
      Alert.alert('This Clip cannot be saved', 'This Exercise shows a photo. Remove the photo first.');
      return;
    }
    router.back();
  }

  const text = { color: colors.text };
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text style={[styles.name, text]} numberOfLines={2}>
        {exercise.name}
      </Text>
      <VideoView player={player} style={styles.video} contentFit="contain" nativeControls />
      <Text style={[styles.hint, text]}>
        Play or scrub to a new start or end, then set it to where the video is.
      </Text>
      <TimeRow
        label="Start"
        ms={times.startMs}
        onSet={() => setTimes((current) => ({ ...current, startMs: playerTimeMs() }))}
      />
      <TimeRow
        label="End"
        ms={times.endMs}
        onSet={() => setTimes((current) => ({ ...current, endMs: playerTimeMs() }))}
      />
      <Pressable style={[styles.save, { backgroundColor: colors.primary }]} onPress={save}>
        <Text style={styles.saveText}>Save</Text>
      </Pressable>
    </ScrollView>
  );
}

function TimeRow({ label, ms, onSet }: { label: string; ms: number; onSet: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { backgroundColor: colors.card }]}>
      <Text style={[styles.rowLabel, { color: colors.text }]}>
        {label} {formatClipTime(ms)}
      </Text>
      <Pressable style={styles.set} onPress={onSet}>
        <Text style={[styles.setText, { color: colors.primary }]}>
          Set {label.toLowerCase()} here
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  name: { fontSize: 22, fontWeight: '600' },
  video: { width: '100%', height: 380, backgroundColor: 'black', borderRadius: 12 },
  hint: { fontSize: 15, opacity: 0.7, textAlign: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 10,
    paddingLeft: 16,
  },
  rowLabel: { fontSize: 17, fontVariant: ['tabular-nums'] },
  set: { paddingVertical: 12, paddingHorizontal: 16 },
  setText: { fontSize: 17 },
  save: { borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginTop: 8 },
  saveText: { color: 'white', fontSize: 17, fontWeight: '600' },
});
