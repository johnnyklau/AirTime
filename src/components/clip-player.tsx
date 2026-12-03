import { useEvent, useEventListener } from 'expo';
import { useVideoPlayer, type VideoPlayer, VideoView } from 'expo-video';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PlayableClip } from '@/core';
import { mediaUri } from '@/media/media-files';

/** Loops only the Clip's time range, starting muted. A tap turns the sound on or off. */
export function ClipPlayer({ clip }: { clip: PlayableClip }) {
  const startSeconds = clip.startMs / 1000;
  const endSeconds = clip.endMs / 1000;
  const player = useVideoPlayer(mediaUri(clip.videoPath), (created) => {
    created.muted = true;
    created.timeUpdateEventInterval = 0.05;
    created.currentTime = startSeconds;
    created.play();
  });
  const { muted } = useEvent(player, 'mutedChange', { muted: player.muted });

  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (currentTime < startSeconds || currentTime >= endSeconds) seek(player, startSeconds);
  });
  useEventListener(player, 'playToEnd', () => {
    seek(player, startSeconds);
    player.play();
  });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={muted ? 'Turn sound on' : 'Turn sound off'}
      onPress={() => setMuted(player, !muted)}
    >
      <VideoView player={player} style={styles.video} contentFit="contain" nativeControls={false} />
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{muted ? 'Tap for sound' : 'Sound on'}</Text>
      </View>
    </Pressable>
  );
}

// The player is a native object that outlives renders, so it is changed through these helpers.
function seek(player: VideoPlayer, seconds: number) {
  player.currentTime = seconds;
}

function setMuted(player: VideoPlayer, muted: boolean) {
  player.muted = muted;
}

const styles = StyleSheet.create({
  video: { width: '100%', height: 380, backgroundColor: 'black', borderRadius: 12 },
  badge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  badgeText: { color: 'white', fontSize: 13, fontWeight: '600' },
});
