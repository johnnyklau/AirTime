import { useLocalSearchParams, useRouter, useTheme } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
} from "react-native";

import { ClipNudges } from "@/components/clip-nudges";
import { clipProblems } from "@/components/clip-problems";
import {
  editExercise,
  type Exercise,
  getClipToChange,
  getExercise,
  parseClip,
  parseExerciseId,
  parseExerciseName,
  setExerciseClip,
  type SourceVideo,
  useDatabase,
} from "@/core";
import { mediaUri } from "@/media/media-files";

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
    return (
      <Text style={[styles.hint, { color: colors.text }]}>
        This Clip no longer exists.
      </Text>
    );
  }
  const { exercise, video, ...times } = found;
  return <ClipEditor exercise={exercise} video={video} initialTimes={times} />;
}

function ClipEditor({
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
    created.muted = true;
    created.currentTime = initialTimes.startMs / 1000;
  });
  const [times, setTimes] = useState(initialTimes);
  const [nameText, setNameText] = useState(exercise.name);

  const playerTimeMs = () =>
    Math.min(Math.round(player.currentTime * 1000), video.lengthMs);

  function save() {
    const name = parseExerciseName(nameText);
    if (!name) {
      Alert.alert(
        "This Clip needs a name",
        "Type a name for the Exercise this Clip shows.",
      );
      return;
    }
    const clip = parseClip(video, times);
    if (typeof clip === "string") {
      Alert.alert("This Clip cannot be saved", clipProblems[clip]);
      return;
    }
    if (setExerciseClip(db, exercise.id, clip) === "exercise-has-photo") {
      Alert.alert(
        "This Clip cannot be saved",
        "This Exercise shows a photo. Remove the photo first.",
      );
      return;
    }
    editExercise(db, exercise.id, { name, notes: exercise.notes });
    router.back();
  }

  const text = { color: colors.text };
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
    >
      <TextInput
        style={[
          styles.name,
          text,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
        value={nameText}
        onChangeText={setNameText}
        placeholder={exercise.name}
        accessibilityLabel="Clip name"
        returnKeyType="done"
      />
      <VideoView
        player={player}
        style={styles.video}
        contentFit="contain"
        nativeControls
      />
      <Text style={[styles.hint, text]}>
        Play or scrub to a new start or end and set it there, or nudge it.
      </Text>
      <ClipNudges
        video={video}
        times={times}
        player={player}
        onChange={setTimes}
        onSetHere={(edge) =>
          setTimes((current) =>
            edge === "start"
              ? { ...current, startMs: playerTimeMs() }
              : { ...current, endMs: playerTimeMs() },
          )
        }
      />
      <Pressable
        style={[styles.save, { backgroundColor: colors.primary }]}
        onPress={save}
      >
        <Text style={styles.saveText}>Save</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  name: {
    fontSize: 22,
    fontWeight: "600",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  video: {
    width: "100%",
    height: 380,
    backgroundColor: "black",
    borderRadius: 12,
  },
  hint: { fontSize: 15, opacity: 0.7, textAlign: "center" },
  save: {
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 8,
  },
  saveText: { color: "white", fontSize: 17, fontWeight: "600" },
});
