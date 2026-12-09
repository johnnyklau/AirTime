import {
  Link,
  useFocusEffect,
  useLocalSearchParams,
  usePreventRemove,
  useTheme,
} from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ClipNudges } from '@/components/clip-nudges';
import { clipProblems } from '@/components/clip-problems';
import { ClipTimeline } from '@/components/clip-timeline';
import { seek } from '@/components/play-range';
import { RoutineOffer } from '@/components/routine-offer';
import {
  type Clip,
  createExercise,
  defaultClipName,
  type Exercise,
  formatClipTime,
  getExercise,
  getSourceVideo,
  listVideoClips,
  parseClip,
  parseExerciseName,
  parseSourceVideoId,
  resumePointMs,
  type SourceVideo,
  useDatabase,
} from '@/core';
import { mediaUri } from '@/media/media-files';

type Marking =
  | { step: 'start' }
  | { step: 'end'; startMs: number }
  | { step: 'name'; clip: Clip }
  | { step: 'offer'; exercises: Exercise[]; leave: () => void };

export default function MarkClipsScreen() {
  const db = useDatabase();
  const { colors } = useTheme();
  const { id: idText } = useLocalSearchParams<{ id: string }>();
  const [video] = useState(() => {
    const id = parseSourceVideoId(idText);
    return id ? getSourceVideo(db, id) : undefined;
  });

  if (!video) {
    return <Text style={[styles.hint, { color: colors.text }]}>This video no longer exists.</Text>;
  }
  return <ClipMarker video={video} />;
}

function ClipMarker({ video }: { video: SourceVideo }) {
  const db = useDatabase();
  const { colors } = useTheme();
  // Every Clip of the video, earlier visits included. `marked` holds only this visit's, in the order saved.
  const [clips, setClips] = useState(() => listVideoClips(db, video.id));
  const player = useVideoPlayer(mediaUri(video.relativePath), (created) => {
    created.muted = true;
    created.timeUpdateEventInterval = 0.25;
    // Open paused where marking stopped last time.
    created.currentTime = resumePointMs(clips) / 1000;
  });
  const [marking, setMarking] = useState<Marking>({ step: 'start' });
  const [nameText, setNameText] = useState('');
  const [marked, setMarked] = useState<{ exercise: Exercise; clip: Clip }[]>([]);
  const [scrubbing, setScrubbing] = useState(false);

  // Edit Clip may have renamed or moved a Clip.
  useFocusEffect(useCallback(() => setClips(listVideoClips(db, video.id)), [db, video.id]));

  // Leaving after marking Clips offers to add their Exercises to a Routine first.
  // Leaving again while the offer shows skips it.
  usePreventRemove(marked.length > 0 && marking.step !== 'offer', ({ repeat }) => {
    player.pause();
    const exercises = marked.flatMap(({ exercise }) => getExercise(db, exercise.id) ?? []);
    if (exercises.length === 0) repeat();
    else setMarking({ step: 'offer', exercises, leave: repeat });
  });

  // After a Clip is saved, carry on from its end so the next Clip can be marked. This runs after the
  // nudge control unmounts, so its edge preview cannot pull the player back.
  const lastEndMs = marked.at(-1)?.clip.endMs;
  useEffect(() => {
    if (lastEndMs === undefined) return;
    seek(player, lastEndMs / 1000);
    if (lastEndMs < video.lengthMs) player.play();
  }, [lastEndMs, marked.length, player, video.lengthMs]);

  const playerTimeMs = () => Math.min(Math.round(player.currentTime * 1000), video.lengthMs);

  function markEnd(startMs: number) {
    const clip = parseClip(video, { startMs, endMs: playerTimeMs() });
    if (typeof clip === 'string') {
      Alert.alert('This Clip cannot be saved', clipProblems[clip]);
      return;
    }
    player.pause();
    setNameText('');
    setMarking({ step: 'name', clip });
  }

  function save(clip: Clip, name = defaultClipName(clip)) {
    const exercise = createExercise(db, { name, clip });
    setMarked((list) => [...list, { exercise, clip }]);
    setClips(listVideoClips(db, video.id));
    setMarking({ step: 'start' });
  }

  function goTo(ms: number) {
    player.pause();
    seek(player, ms / 1000);
  }

  if (marking.step === 'offer') {
    return <RoutineOffer exercises={marking.exercises} onDone={marking.leave} />;
  }

  const text = { color: colors.text };
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      scrollEnabled={!scrubbing}
    >
      <VideoView player={player} style={styles.video} contentFit="contain" nativeControls />
      <ClipTimeline
        player={player}
        lengthMs={video.lengthMs}
        clips={clips}
        marking={
          marking.step === 'end'
            ? { startMs: marking.startMs }
            : marking.step === 'name'
              ? marking.clip
              : undefined
        }
        onScrubbingChange={setScrubbing}
      />
      {marking.step === 'start' && (
        <>
          <Text style={[styles.hint, text]}>
            Play or scrub to where an Exercise starts, then mark the start.
          </Text>
          <Button
            title="Mark start"
            onPress={() => setMarking({ step: 'end', startMs: playerTimeMs() })}
          />
        </>
      )}
      {marking.step === 'end' && (
        <>
          <Text style={[styles.hint, text]}>
            Starts at {formatClipTime(marking.startMs)}. Play or scrub to where it ends, then mark
            the end.
          </Text>
          <Button title="Mark end" onPress={() => markEnd(marking.startMs)} />
          <Button title="Start again" quiet onPress={() => setMarking({ step: 'start' })} />
        </>
      )}
      {marking.step === 'name' && (
        <>
          <Text style={[styles.hint, text]}>
            Nudge the start or end if it is off, then name the Exercise.
          </Text>
          <ClipNudges
            video={video}
            times={marking.clip}
            player={player}
            onChange={(clip) => setMarking({ step: 'name', clip })}
          />
          <TextInput
            style={[
              styles.input,
              text,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            value={nameText}
            onChangeText={setNameText}
            placeholder={defaultClipName(marking.clip)}
            returnKeyType="done"
            onSubmitEditing={() => save(marking.clip, parseExerciseName(nameText))}
          />
          <View style={styles.row}>
            <Button title="Skip" quiet onPress={() => save(marking.clip)} />
            <Button title="Save" onPress={() => save(marking.clip, parseExerciseName(nameText))} />
          </View>
        </>
      )}
      {clips.length > 0 && (
        <View style={styles.clips}>
          <Text style={[styles.label, text]}>Clips in this video</Text>
          {clips.map((clip) => (
            <View key={clip.id} style={[styles.clipRow, { borderColor: colors.border }]}>
              <View style={styles.clipText}>
                <Link
                  href={{ pathname: '/videos/clips/[id]', params: { id: clip.id } }}
                  style={[styles.clipName, text]}
                  numberOfLines={1}
                >
                  {clip.name}
                </Link>
                <Text style={[styles.clipTimes, text]}>
                  {formatClipTime(clip.startMs)}–{formatClipTime(clip.endMs)}
                </Text>
              </View>
              <JumpButton title="Start" clipName={clip.name} onPress={() => goTo(clip.startMs)} />
              <JumpButton title="End" clipName={clip.name} onPress={() => goTo(clip.endMs)} />
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

function Button({
  title,
  quiet,
  onPress,
}: {
  title: string;
  quiet?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      style={[styles.button, !quiet && { backgroundColor: colors.primary }]}
      onPress={onPress}
    >
      <Text style={[styles.buttonText, { color: quiet ? colors.primary : 'white' }]}>{title}</Text>
    </Pressable>
  );
}

/** Moves the video to one edge of a listed Clip. */
function JumpButton({
  title,
  clipName,
  onPress,
}: {
  title: 'Start' | 'End';
  clipName: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Go to the ${title.toLowerCase()} of ${clipName}`}
      style={[styles.jump, { borderColor: colors.primary }]}
      onPress={onPress}
    >
      <Text style={[styles.jumpText, { color: colors.primary }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  video: { width: '100%', height: 380, backgroundColor: 'black', borderRadius: 12 },
  hint: { fontSize: 15, opacity: 0.7, textAlign: 'center' },
  input: { fontSize: 17, borderWidth: StyleSheet.hairlineWidth, borderRadius: 10, padding: 12 },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  button: { borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24, alignItems: 'center' },
  buttonText: { fontSize: 17, fontWeight: '600' },
  clips: { marginTop: 12 },
  label: { fontSize: 13, opacity: 0.6, textTransform: 'uppercase', marginBottom: 6 },
  clipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  clipText: { flex: 1, gap: 2 },
  clipName: { fontSize: 17 },
  clipTimes: { fontSize: 15, opacity: 0.6, fontVariant: ['tabular-nums'] },
  jump: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  jumpText: { fontSize: 15, fontWeight: '600' },
});
