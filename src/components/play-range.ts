import { useEventListener } from 'expo';
import type { VideoPlayer } from 'expo-video';
import { useEffect, useRef } from 'react';

// Playback overshoots the end by at most one time update; anything further is a seek.
const jumpToleranceSeconds = 0.5;

export type PlayRange = { startMs: number; endMs: number };

/**
 * Plays `range` from its start whenever it changes, and keeps the player inside it.
 * At the end it loops, or calls `onEnd` when one is given. With no range, the player is left alone.
 * With `onEnd`, a jump out of the range after it started (the user seeking elsewhere) ends the range
 * without calling `onEnd`, so the player stays where the user sent it.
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
  const released = useRef(false);
  // A range needs frequent time updates to stop on time. The interval the player had before the
  // range started is put back when the range ends or the user seeks away from it.
  const intervalBefore = useRef<number>(undefined);

  useEffect(() => {
    if (startSeconds === undefined) {
      restoreInterval(player, intervalBefore);
      return;
    }
    reachedRange.current = false;
    released.current = false;
    intervalBefore.current ??= player.timeUpdateEventInterval;
    playFrom(player, startSeconds);
  }, [player, startSeconds, endSeconds]);

  function finish(start: number) {
    if (onEnd) onEnd();
    else playFrom(player, start);
  }

  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (startSeconds === undefined || endSeconds === undefined || released.current) return;
    const jumpedAway =
      currentTime < startSeconds || currentTime > endSeconds + jumpToleranceSeconds;
    if (onEnd && reachedRange.current && jumpedAway) {
      released.current = true;
      restoreInterval(player, intervalBefore);
      return;
    }
    if (currentTime >= startSeconds && currentTime < endSeconds) reachedRange.current = true;
    else if (currentTime < startSeconds || !reachedRange.current) seek(player, startSeconds);
    else finish(startSeconds);
  });
  useEventListener(player, 'playToEnd', () => {
    if (startSeconds !== undefined && !released.current) finish(startSeconds);
  });
}

// The player is a native object that outlives renders, so it is changed through these helpers.
export function seek(player: VideoPlayer, seconds: number) {
  player.currentTime = seconds;
}

function restoreInterval(player: VideoPlayer, saved: { current: number | undefined }) {
  if (saved.current === undefined) return;
  player.timeUpdateEventInterval = saved.current;
  saved.current = undefined;
}

function playFrom(player: VideoPlayer, seconds: number) {
  player.timeUpdateEventInterval = 0.05;
  seek(player, seconds);
  player.play();
}
