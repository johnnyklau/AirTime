import { useEventListener } from 'expo';
import type { VideoPlayer } from 'expo-video';
import { useEffect, useRef } from 'react';

export type PlayRange = { startMs: number; endMs: number };

/**
 * Plays `range` from its start whenever it changes, and keeps the player inside it.
 * At the end it loops, or calls `onEnd` when one is given. With no range, the player is left alone.
 */
export function usePlayRange(
  player: VideoPlayer,
  range: PlayRange | undefined,
  onEnd?: () => void,
) {
  const startSeconds = range && range.startMs / 1000;
  const endSeconds = range && range.endMs / 1000;
  // A time update can still report where the player was before the seek to the start.
  // Until the player reports a time inside the range, any time outside it means "go to the start".
  const reachedRange = useRef(false);

  useEffect(() => {
    if (startSeconds === undefined) return;
    reachedRange.current = false;
    playFrom(player, startSeconds);
  }, [player, startSeconds, endSeconds]);

  function finish(start: number) {
    if (onEnd) onEnd();
    else playFrom(player, start);
  }

  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (startSeconds === undefined || endSeconds === undefined) return;
    if (currentTime >= startSeconds && currentTime < endSeconds) reachedRange.current = true;
    else if (currentTime < startSeconds || !reachedRange.current) seek(player, startSeconds);
    else finish(startSeconds);
  });
  useEventListener(player, 'playToEnd', () => {
    if (startSeconds !== undefined) finish(startSeconds);
  });
}

// The player is a native object that outlives renders, so it is changed through these helpers.
export function seek(player: VideoPlayer, seconds: number) {
  player.currentTime = seconds;
}

function playFrom(player: VideoPlayer, seconds: number) {
  player.timeUpdateEventInterval = 0.05;
  seek(player, seconds);
  player.play();
}
