import { useTheme } from 'expo-router';
import type { VideoPlayer } from 'expo-video';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  type Clip,
  type ClipEdge,
  formatClipTimeTenths,
  nudgeClip,
  type SourceVideo,
} from '@/core';

import { type PlayRange, seek, usePlayRange } from './play-range';

const edges = [
  { edge: 'start', label: 'Start', key: 'startMs' },
  { edge: 'end', label: 'End', key: 'endMs' },
] as const satisfies readonly { edge: ClipEdge; label: string; key: keyof PlayRange }[];

const nudges = [
  { byMs: -1_000, label: '−1 s', spoken: 'back 1 second' },
  { byMs: -100, label: '−0.1 s', spoken: 'back a tenth of a second' },
  { byMs: 100, label: '+0.1 s', spoken: 'forward a tenth of a second' },
  { byMs: 1_000, label: '+1 s', spoken: 'forward 1 second' },
];

const previewAroundMs = 1_000;

/**
 * Buttons that move a Clip's start or end in small steps. A step that `nudgeClip` refuses is disabled.
 * After each step, `player` plays about a second either side of the moved edge, then stops on it.
 */
export function ClipNudges({
  video,
  times,
  player,
  onChange,
  onSetHere,
}: {
  video: SourceVideo;
  times: PlayRange;
  player: VideoPlayer;
  onChange: (clip: Clip) => void;
  onSetHere?: (edge: ClipEdge) => void;
}) {
  const { colors } = useTheme();
  const [preview, setPreview] = useState<PlayRange & { edgeMs: number }>();

  usePlayRange(player, preview, () => {
    player.pause();
    if (preview) seek(player, preview.edgeMs / 1000);
    setPreview(undefined);
  });

  function apply(clip: Clip, edgeMs: number) {
    onChange(clip);
    setPreview({
      edgeMs,
      startMs: Math.max(0, edgeMs - previewAroundMs),
      endMs: Math.min(video.lengthMs, edgeMs + previewAroundMs),
    });
  }

  return (
    <View style={styles.edges}>
      {edges.map(({ edge, label, key }) => (
        <View key={edge} style={[styles.edge, { backgroundColor: colors.card }]}>
          <View style={styles.header}>
            <Text style={[styles.time, { color: colors.text }]}>
              {label} {formatClipTimeTenths(times[key])}
            </Text>
            {onSetHere && (
              <Pressable style={styles.setHere} onPress={() => onSetHere(edge)}>
                <Text style={[styles.setHereText, { color: colors.primary }]}>
                  Set {edge} here
                </Text>
              </Pressable>
            )}
          </View>
          <View style={styles.nudges}>
            {nudges.map(({ byMs, label: nudgeLabel, spoken }) => {
              const nudged = nudgeClip(video, times, edge, byMs);
              const refused = typeof nudged === 'string';
              return (
                <Pressable
                  key={byMs}
                  accessibilityRole="button"
                  accessibilityLabel={`Move ${edge} ${spoken}`}
                  accessibilityState={{ disabled: refused }}
                  disabled={refused}
                  style={[styles.nudge, { borderColor: colors.primary }, refused && styles.refused]}
                  onPress={() => !refused && apply(nudged, nudged[key])}
                >
                  <Text style={[styles.nudgeText, { color: colors.primary }]}>{nudgeLabel}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  edges: { gap: 12 },
  edge: { borderRadius: 10, padding: 12, gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  time: { fontSize: 17, fontVariant: ['tabular-nums'] },
  setHere: { marginVertical: -8, paddingVertical: 8, paddingLeft: 16 },
  setHereText: { fontSize: 17 },
  nudges: { flexDirection: 'row', gap: 8 },
  nudge: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  refused: { opacity: 0.35 },
  nudgeText: { fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
