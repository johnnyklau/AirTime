import { describe, expect, it } from '@jest/globals';

import {
  addSourceVideo,
  type Clip,
  createExercise,
  defaultClipName,
  type ExerciseName,
  formatClipTimeTenths,
  getClipToChange,
  getExercise,
  getExerciseClip,
  setExerciseClip,
  getSourceVideo,
  listExercises,
  nudgeClip,
  parseClip,
  parseExerciseName,
  parseSourceVideoId,
  type SourceVideo,
} from './index';
import { createTestDatabase } from './test-database';

function named(text: string): ExerciseName {
  const name = parseExerciseName(text);
  if (!name) throw new Error(`"${text}" is not an Exercise name`);
  return name;
}

function clipIn(video: SourceVideo, startMs: number, endMs: number): Clip {
  const clip = parseClip(video, { startMs, endMs });
  if (typeof clip === 'string') throw new Error(`${startMs}–${endMs} is not a Clip: ${clip}`);
  return clip;
}

function withThirtySecondVideo() {
  const db = createTestDatabase();
  const video = addSourceVideo(db, { relativePath: 'media/videos/reel.mov', lengthMs: 30_000 });
  return { db, video };
}

describe('adding a Source Video', () => {
  it('saves its path and length, rounded to whole milliseconds', () => {
    const db = createTestDatabase();

    const video = addSourceVideo(db, { relativePath: 'media/videos/reel.mov', lengthMs: 12_345.6 });

    expect(getSourceVideo(db, video.id)).toEqual({
      id: video.id,
      relativePath: 'media/videos/reel.mov',
      lengthMs: 12_346,
    });
  });

  it('refuses a video with no length', () => {
    const db = createTestDatabase();

    expect(() =>
      addSourceVideo(db, { relativePath: 'media/videos/empty.mov', lengthMs: 0 }),
    ).toThrow();
  });

  it('refuses a path that is not inside app storage', () => {
    const db = createTestDatabase();

    for (const relativePath of ['/var/mobile/reel.mov', 'file:///var/mobile/reel.mov']) {
      expect(() => addSourceVideo(db, { relativePath, lengthMs: 30_000 })).toThrow();
    }
  });
});

describe('marking a Clip', () => {
  it('accepts a start before the end, inside the Source Video', () => {
    const { video } = withThirtySecondVideo();

    expect(parseClip(video, { startMs: 2_000, endMs: 9_500 })).toEqual({
      sourceVideoId: video.id,
      startMs: 2_000,
      endMs: 9_500,
    });
  });

  it('accepts a Clip that covers the whole Source Video', () => {
    const { video } = withThirtySecondVideo();

    expect(parseClip(video, { startMs: 0, endMs: 30_000 })).toMatchObject({
      startMs: 0,
      endMs: 30_000,
    });
  });

  it('rounds times to whole milliseconds', () => {
    const { video } = withThirtySecondVideo();

    expect(parseClip(video, { startMs: 1_000.4, endMs: 2_000.6 })).toMatchObject({
      startMs: 1_000,
      endMs: 2_001,
    });
  });

  it('rejects a start that is not before the end', () => {
    const { video } = withThirtySecondVideo();

    expect(parseClip(video, { startMs: 5_000, endMs: 5_000 })).toBe('start-not-before-end');
    expect(parseClip(video, { startMs: 9_000, endMs: 2_000 })).toBe('start-not-before-end');
  });

  it('rejects a Clip that falls outside the Source Video', () => {
    const { video } = withThirtySecondVideo();

    expect(parseClip(video, { startMs: -1, endMs: 5_000 })).toBe('outside-video');
    expect(parseClip(video, { startMs: 25_000, endMs: 30_001 })).toBe('outside-video');
    expect(parseClip(video, { startMs: 31_000, endMs: 40_000 })).toBe('outside-video');
  });

  it('rejects times that are not numbers', () => {
    const { video } = withThirtySecondVideo();

    expect(typeof parseClip(video, { startMs: NaN, endMs: 5_000 })).toBe('string');
    expect(typeof parseClip(video, { startMs: 0, endMs: NaN })).toBe('string');
  });
});

describe('turning Clips into Exercises', () => {
  it('makes each Clip in one Source Video its own Exercise that plays that range', () => {
    const { db, video } = withThirtySecondVideo();

    const squat = createExercise(db, {
      name: named('Goblet squat'),
      clip: clipIn(video, 0, 8_000),
    });
    const lunge = createExercise(db, { name: named('Lunge'), clip: clipIn(video, 8_000, 15_000) });
    const plank = createExercise(db, { name: named('Plank'), clip: clipIn(video, 20_000, 30_000) });

    expect(listExercises(db).map((exercise) => exercise.name)).toEqual([
      'Goblet squat',
      'Lunge',
      'Plank',
    ]);
    expect(getExerciseClip(db, squat.id)).toEqual({
      startMs: 0,
      endMs: 8_000,
      videoPath: 'media/videos/reel.mov',
    });
    expect(getExerciseClip(db, lunge.id)).toEqual({
      startMs: 8_000,
      endMs: 15_000,
      videoPath: 'media/videos/reel.mov',
    });
    expect(getExerciseClip(db, plank.id)).toEqual({
      startMs: 20_000,
      endMs: 30_000,
      videoPath: 'media/videos/reel.mov',
    });
  });

  it('gives an Exercise without a Clip nothing to play', () => {
    const db = createTestDatabase();

    const chinTuck = createExercise(db, { name: named('Chin tuck') });

    expect(getExerciseClip(db, chinTuck.id)).toBeUndefined();
  });

  it('names a skipped Clip after its start and end', () => {
    const db = createTestDatabase();
    const video = addSourceVideo(db, { relativePath: 'media/videos/long.mov', lengthMs: 600_000 });
    const clip = clipIn(video, 5_400, 72_999);

    const exercise = createExercise(db, { name: defaultClipName(clip), clip });

    expect(exercise.name).toBe('Clip 0:05–1:12');
  });
});

describe('reading a Source Video id from a route', () => {
  it('accepts the id of a saved Source Video', () => {
    const { db, video } = withThirtySecondVideo();

    const id = parseSourceVideoId(String(video.id));

    expect(id && getSourceVideo(db, id)?.relativePath).toBe('media/videos/reel.mov');
  });

  it('refuses text that is not a whole positive number', () => {
    for (const text of ['', 'new', '0', '-1', '1.5']) {
      expect(parseSourceVideoId(text)).toBeUndefined();
    }
  });
});

describe('changing a Clip', () => {
  it('plays the new times and keeps the Exercise and the other Clips in the video', () => {
    const { db, video } = withThirtySecondVideo();
    const squat = createExercise(db, {
      name: named('Goblet squat'),
      notes: 'Heels down',
      clip: clipIn(video, 0, 8_000),
    });
    const lunge = createExercise(db, { name: named('Lunge'), clip: clipIn(video, 8_000, 15_000) });

    setExerciseClip(db, squat.id, clipIn(video, 1_500, 7_250));

    expect(getExerciseClip(db, squat.id)).toEqual({
      startMs: 1_500,
      endMs: 7_250,
      videoPath: 'media/videos/reel.mov',
    });
    expect(getExercise(db, squat.id)).toEqual({
      id: squat.id,
      name: 'Goblet squat',
      notes: 'Heels down',
    });
    expect(getExerciseClip(db, lunge.id)).toMatchObject({ startMs: 8_000, endMs: 15_000 });
  });

  it('starts from the current times and the whole Source Video', () => {
    const { db, video } = withThirtySecondVideo();
    const squat = createExercise(db, {
      name: named('Goblet squat'),
      clip: clipIn(video, 2_000, 9_000),
    });

    expect(getClipToChange(db, squat.id)).toEqual({ video, startMs: 2_000, endMs: 9_000 });
  });

  it('has nothing to change for an Exercise without a Clip', () => {
    const db = createTestDatabase();

    const chinTuck = createExercise(db, { name: named('Chin tuck') });

    expect(getClipToChange(db, chinTuck.id)).toBeUndefined();
  });
});

describe('nudging a Clip', () => {
  it('moves only the nudged edge, by the nudge', () => {
    const { video } = withThirtySecondVideo();
    const clip = clipIn(video, 5_000, 12_000);

    expect(nudgeClip(video, clip, 'start', -1_000)).toEqual(clipIn(video, 4_000, 12_000));
    expect(nudgeClip(video, clip, 'start', 100)).toEqual(clipIn(video, 5_100, 12_000));
    expect(nudgeClip(video, clip, 'end', -100)).toEqual(clipIn(video, 5_000, 11_900));
    expect(nudgeClip(video, clip, 'end', 1_000)).toEqual(clipIn(video, 5_000, 13_000));
  });

  it('lets the start reach the beginning of the Source Video but not go before it', () => {
    const { video } = withThirtySecondVideo();

    expect(nudgeClip(video, clipIn(video, 1_000, 8_000), 'start', -1_000)).toMatchObject({
      startMs: 0,
    });
    expect(nudgeClip(video, clipIn(video, 0, 8_000), 'start', -100)).toBe('outside-video');
    expect(nudgeClip(video, clipIn(video, 500, 8_000), 'start', -1_000)).toBe('outside-video');
  });

  it('lets the end reach the end of the Source Video but not go past it', () => {
    const { video } = withThirtySecondVideo();

    expect(nudgeClip(video, clipIn(video, 20_000, 29_900), 'end', 100)).toMatchObject({
      endMs: 30_000,
    });
    expect(nudgeClip(video, clipIn(video, 20_000, 30_000), 'end', 100)).toBe('outside-video');
    expect(nudgeClip(video, clipIn(video, 20_000, 29_500), 'end', 1_000)).toBe('outside-video');
  });

  it('refuses to move the start onto or past the end', () => {
    const { video } = withThirtySecondVideo();

    expect(nudgeClip(video, clipIn(video, 5_000, 5_100), 'start', 100)).toBe(
      'start-not-before-end',
    );
    expect(nudgeClip(video, clipIn(video, 5_000, 5_500), 'start', 1_000)).toBe(
      'start-not-before-end',
    );
    expect(nudgeClip(video, clipIn(video, 5_000, 5_200), 'start', 100)).toMatchObject({
      startMs: 5_100,
      endMs: 5_200,
    });
  });

  it('refuses to move the end onto or before the start', () => {
    const { video } = withThirtySecondVideo();

    expect(nudgeClip(video, clipIn(video, 5_000, 5_100), 'end', -100)).toBe(
      'start-not-before-end',
    );
    expect(nudgeClip(video, clipIn(video, 5_000, 5_900), 'end', -1_000)).toBe(
      'start-not-before-end',
    );
  });

  it('shows a time to the tenth of a second', () => {
    expect(formatClipTimeTenths(0)).toBe('0:00.0');
    expect(formatClipTimeTenths(5_449)).toBe('0:05.4');
    expect(formatClipTimeTenths(65_100)).toBe('1:05.1');
  });
});
