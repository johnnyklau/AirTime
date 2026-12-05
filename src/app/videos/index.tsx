import {
  launchImageLibraryAsync,
  UIImagePickerPreferredAssetRepresentationMode,
} from 'expo-image-picker';
import { Link, Stack, useFocusEffect, useRouter, useTheme } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  addSourceVideo,
  type ClipExercise,
  deleteSourceVideo,
  formatClipTime,
  listSourceVideos,
  NotEnoughSpaceError,
  type SourceVideo,
  useDatabase,
} from '@/core';
import { mediaUri, storePickedVideo } from '@/media/media-files';

type ListedVideo = SourceVideo & { exercises: ClipExercise[] };

export default function VideosScreen() {
  const db = useDatabase();
  const router = useRouter();
  const { colors } = useTheme();
  const [adding, setAdding] = useState(false);
  const [videos, setVideos] = useState<ListedVideo[]>([]);

  useFocusEffect(
    useCallback(() => {
      setVideos(listSourceVideos(db));
    }, [db]),
  );

  async function addVideo() {
    setAdding(true);
    try {
      const result = await launchImageLibraryAsync({
        mediaTypes: ['videos'],
        preferredAssetRepresentationMode: UIImagePickerPreferredAssetRepresentationMode.Current,
      });
      if (result.canceled) return;
      const [picked] = result.assets;
      if (!picked.duration) {
        Alert.alert('AirTime could not read this video', 'Pick another video and try again.');
        return;
      }
      const relativePath = await storePickedVideo(picked.uri);
      const video = addSourceVideo(db, { relativePath, lengthMs: picked.duration });
      router.push({ pathname: '/videos/[id]', params: { id: video.id } });
    } catch (error) {
      if (error instanceof NotEnoughSpaceError) {
        Alert.alert(
          'Not enough space',
          `This video needs ${megabytes(error.neededBytes)}, and your iPhone has ${megabytes(error.freeBytes)} free. Free up some space, then add it again.`,
        );
      } else {
        Alert.alert(
          'AirTime could not add this video',
          error instanceof Error ? error.message : String(error),
        );
      }
    } finally {
      setAdding(false);
    }
  }

  function confirmDelete(video: ListedVideo) {
    Alert.alert('Delete this video?', `${affected(video.exercises)}This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteSourceVideo(db, video.id);
          setVideos(listSourceVideos(db));
        },
      },
    ]);
  }

  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon="plus"
          accessibilityLabel="Add a video from Photos"
          disabled={adding}
          onPress={addVideo}
        />
      </Stack.Toolbar>
      <FlatList
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.list}
        contentInsetAdjustmentBehavior="automatic"
        data={videos}
        keyExtractor={(video) => String(video.id)}
        ListHeaderComponent={adding ? <ActivityIndicator style={styles.adding} /> : undefined}
        ListEmptyComponent={
          adding ? undefined : (
            <View style={styles.empty}>
              <Text style={[styles.message, { color: colors.text }]}>
                Add a video from Photos, then mark each Exercise in it as a Clip.
              </Text>
              <Pressable style={styles.addButton} onPress={addVideo}>
                <Text style={[styles.addButtonText, { color: colors.primary }]}>
                  Add a video from Photos
                </Text>
              </Pressable>
            </View>
          )
        }
        renderItem={({ item }) => <VideoCard video={item} onDelete={() => confirmDelete(item)} />}
      />
    </>
  );
}

function VideoCard({ video, onDelete }: { video: ListedVideo; onDelete: () => void }) {
  const { colors } = useTheme();
  const player = useVideoPlayer(mediaUri(video.relativePath), (created) => {
    created.muted = true;
  });
  const text = { color: colors.text };
  const count = video.exercises.length;

  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <View style={styles.header}>
        <VideoView
          player={player}
          style={styles.thumbnail}
          contentFit="cover"
          nativeControls={false}
        />
        <View style={styles.headerText}>
          <Text style={[styles.title, text]}>{formatClipTime(video.lengthMs)} video</Text>
          <Text style={[styles.subtitle, text]}>
            {count === 0 ? 'No Clips yet' : `${count} ${count === 1 ? 'Exercise' : 'Exercises'}`}
          </Text>
        </View>
      </View>
      {video.exercises.map((exercise) => (
        <Link
          key={exercise.id}
          href={{ pathname: '/videos/clips/[id]', params: { id: exercise.id } }}
          asChild
        >
          <Pressable style={StyleSheet.flatten([styles.exercise, { borderColor: colors.border }])}>
            <Text style={[styles.exerciseName, text]} numberOfLines={1}>
              {exercise.name}
            </Text>
            <Text style={[styles.times, text]}>
              {formatClipTime(exercise.startMs)}–{formatClipTime(exercise.endMs)}
            </Text>
          </Pressable>
        </Link>
      ))}
      <View style={[styles.actions, { borderColor: colors.border }]}>
        <Link href={{ pathname: '/videos/[id]', params: { id: video.id } }} asChild>
          <Pressable style={styles.action}>
            <Text style={[styles.actionText, { color: colors.primary }]}>Mark Clips</Text>
          </Pressable>
        </Link>
        <Pressable style={styles.action} onPress={onDelete}>
          <Text style={[styles.actionText, styles.delete]}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** The warning's first sentence, naming each Exercise that loses its Clip. */
function affected(exercises: ClipExercise[]): string {
  if (exercises.length === 0) return '';
  const names = exercises.map((exercise) => `“${exercise.name}”`).join(', ');
  const their = exercises.length === 1 ? 'its' : 'their';
  return `${names} will lose ${their} Clip and keep ${their} name, notes and places in Routines. `;
}

function megabytes(bytes: number): string {
  return `${Math.ceil(bytes / 1_000_000)} MB`;
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 16 },
  adding: { marginBottom: 16 },
  empty: { alignItems: 'center', padding: 32, gap: 16, marginTop: 48 },
  message: { textAlign: 'center', fontSize: 15, opacity: 0.6 },
  addButton: { paddingVertical: 12, paddingHorizontal: 16 },
  addButtonText: { fontSize: 17 },
  card: { borderRadius: 12, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  thumbnail: { width: 56, height: 80, borderRadius: 8, backgroundColor: 'black' },
  headerText: { flex: 1, gap: 2 },
  title: { fontSize: 17, fontWeight: '600' },
  subtitle: { fontSize: 15, opacity: 0.6 },
  exercise: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  exerciseName: { flex: 1, fontSize: 17 },
  times: { fontSize: 15, opacity: 0.6, fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth },
  action: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  actionText: { fontSize: 17 },
  delete: { color: 'rgb(255, 59, 48)' },
});
