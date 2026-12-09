import { useEventListener } from 'expo';
import { useTheme } from 'expo-router';
import type { VideoPlayer } from 'expo-video';
import { useState } from 'react';
import { type GestureResponderEvent, StyleSheet, View } from 'react-native';

import { type PlayRange, seek } from './play-range';

/**
 * A bar spanning the whole video with a segment for each of `clips`, `marking` highlighted on top, and a
 * playhead that follows `player`. A `marking` with no end yet runs to the playhead. Tapping or dragging on
 * the bar seeks there, and `onScrubbingChange` says when a drag starts and stops so a scroll view around
 * the bar can hold still. The playhead moves only while `player.timeUpdateEventInterval` is above 0.
 */
export function ClipTimeline({
  player,
  lengthMs,
  clips,
  marking,
  onScrubbingChange,
}: {
  player: VideoPlayer;
  lengthMs: number;
  clips: readonly PlayRange[];
  marking?: { startMs: number; endMs?: number };
  onScrubbingChange: (scrubbing: boolean) => void;
}) {
  const { colors } = useTheme();
  const [widthPx, setWidthPx] = useState(0);
  const [playheadMs, setPlayheadMs] = useState(0);

  useEventListener(player, 'timeUpdate', ({ currentTime }) => setPlayheadMs(currentTime * 1000));

  function seekTo({ nativeEvent }: GestureResponderEvent) {
    if (widthPx === 0) return;
    const ms = clampFraction(nativeEvent.locationX / widthPx) * lengthMs;
    setPlayheadMs(ms);
    seek(player, ms / 1000);
  }

  function stopScrubbing() {
    onScrubbingChange(false);
  }

  const at = (ms: number) => `${clampFraction(ms / lengthMs) * 100}%` as const;
  const segment = (startMs: number, endMs: number) => ({
    left: at(Math.min(startMs, endMs)),
    width: at(Math.abs(endMs - startMs)),
  });

  return (
    <View
      accessibilityLabel="Clip timeline"
      accessibilityHint="Tap or drag to move the video"
      style={[styles.bar, { backgroundColor: colors.card, borderColor: colors.border }]}
      onLayout={({ nativeEvent }) => setWidthPx(nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(event) => {
        onScrubbingChange(true);
        seekTo(event);
      }}
      onResponderMove={seekTo}
      onResponderRelease={stopScrubbing}
      onResponderTerminate={stopScrubbing}
    >
      {/* The bar alone takes touches, so `locationX` is always measured from its left edge. */}
      <View style={styles.marks}>
        {clips.map((clip, index) => (
          <View
            key={index}
            style={[
              styles.segment,
              styles.saved,
              { backgroundColor: colors.primary, borderColor: colors.card },
              segment(clip.startMs, clip.endMs),
            ]}
          />
        ))}
        {marking && (
          <View
            style={[
              styles.segment,
              { backgroundColor: colors.primary, borderColor: colors.card },
              segment(marking.startMs, marking.endMs ?? playheadMs),
            ]}
          />
        )}
        <View style={[styles.playhead, { backgroundColor: colors.text, left: at(playheadMs) }]} />
      </View>
    </View>
  );
}

function clampFraction(fraction: number) {
  return Math.min(Math.max(fraction, 0), 1);
}

const styles = StyleSheet.create({
  bar: {
    height: 44,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  marks: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  segment: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    minWidth: 3,
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  saved: { opacity: 0.4 },
  playhead: { position: 'absolute', top: 0, bottom: 0, width: 2, marginLeft: -1 },
});
