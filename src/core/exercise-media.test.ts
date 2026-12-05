import { describe, expect, it } from '@jest/globals';

import {
  addSourceVideo,
  type Clip,
  createExercise,
  editExercise,
  type ExerciseName,
  findUnreferencedMedia,
  getExercise,
  getExerciseClip,
  getExercisePhoto,
  parseClip,
  parseExerciseName,
  setExerciseClip,
  setExercisePhoto,
} from './index';
import { createTestDatabase } from './test-database';

function named(text: string): ExerciseName {
  const name = parseExerciseName(text);
  if (!name) throw new Error(`"${text}" is not an Exercise name`);
  return name;
}

function withVideo() {
  const db = createTestDatabase();
  const video = addSourceVideo(db, { relativePath: 'media/videos/reel.mov', lengthMs: 30_000 });
  const clip = parseClip(video, { startMs: 2_000, endMs: 9_000 }) as Clip;
  return { db, clip };
}

describe('a photo on an Exercise', () => {
  it('can be given when the Exercise is created', () => {
    const db = createTestDatabase();

    const deadBug = createExercise(db, {
      name: named('Dead bug'),
      photoPath: 'media/photos/dead-bug.jpg',
    });

    expect(getExercisePhoto(db, deadBug.id)).toBe('media/photos/dead-bug.jpg');
    expect(getExerciseClip(db, deadBug.id)).toBeUndefined();
  });

  it('can be attached later to an Exercise with nothing to show', () => {
    const db = createTestDatabase();
    const chinTuck = createExercise(db, { name: named('Chin tuck'), notes: '10 slow reps' });

    expect(setExercisePhoto(db, chinTuck.id, 'media/photos/chin-tuck.jpg')).toBeUndefined();

    expect(getExercisePhoto(db, chinTuck.id)).toBe('media/photos/chin-tuck.jpg');
    expect(getExercise(db, chinTuck.id)).toMatchObject({
      name: 'Chin tuck',
      notes: '10 slow reps',
    });
  });

  it('can be replaced, and the old photo file is no longer kept', () => {
    const db = createTestDatabase();
    const plank = createExercise(db, { name: named('Plank'), photoPath: 'media/photos/old.jpg' });

    expect(setExercisePhoto(db, plank.id, 'media/photos/new.jpg')).toBeUndefined();

    expect(getExercisePhoto(db, plank.id)).toBe('media/photos/new.jpg');
    expect(findUnreferencedMedia(db, ['media/photos/old.jpg', 'media/photos/new.jpg'])).toEqual([
      'media/photos/old.jpg',
    ]);
  });

  it('can be removed, which leaves the Exercise with only its name and notes', () => {
    const db = createTestDatabase();
    const plank = createExercise(db, {
      name: named('Plank'),
      notes: 'Squeeze glutes',
      photoPath: 'media/photos/plank.jpg',
    });

    expect(setExercisePhoto(db, plank.id, null)).toBeUndefined();

    expect(getExercisePhoto(db, plank.id)).toBeUndefined();
    expect(getExercise(db, plank.id)).toMatchObject({ name: 'Plank', notes: 'Squeeze glutes' });
    expect(findUnreferencedMedia(db, ['media/photos/plank.jpg'])).toEqual([
      'media/photos/plank.jpg',
    ]);
  });

  it('belongs to one Exercise only', () => {
    const db = createTestDatabase();
    const plank = createExercise(db, { name: named('Plank'), photoPath: 'media/photos/plank.jpg' });
    const lunge = createExercise(db, { name: named('Lunge') });

    setExercisePhoto(db, lunge.id, 'media/photos/lunge.jpg');

    expect(getExercisePhoto(db, plank.id)).toBe('media/photos/plank.jpg');
  });

  it('must be a path inside app storage', () => {
    const db = createTestDatabase();
    const plank = createExercise(db, { name: named('Plank') });

    expect(() => setExercisePhoto(db, plank.id, '/var/mobile/plank.jpg')).toThrow();
    expect(getExercisePhoto(db, plank.id)).toBeUndefined();
  });
});

describe('a Clip attached to an Exercise later', () => {
  it('plays on an Exercise that had nothing to show', () => {
    const { db, clip } = withVideo();
    const squat = createExercise(db, { name: named('Goblet squat') });

    expect(setExerciseClip(db, squat.id, clip)).toBeUndefined();

    expect(getExerciseClip(db, squat.id)).toEqual({
      startMs: 2_000,
      endMs: 9_000,
      videoPath: 'media/videos/reel.mov',
    });
  });
});

describe('a Clip saved with a new name', () => {
  it('renames the Exercise and keeps notes edited since the Clip screen opened', () => {
    const { db, clip } = withVideo();
    const squat = createExercise(db, { name: named('Clip 0:02–0:09'), clip });
    editExercise(db, squat.id, { name: named('Clip 0:02–0:09'), notes: 'Heels down' });

    expect(setExerciseClip(db, squat.id, clip, named('Goblet squat'))).toBeUndefined();

    expect(getExercise(db, squat.id)).toMatchObject({ name: 'Goblet squat', notes: 'Heels down' });
  });

  it('keeps the old name when the Clip is refused', () => {
    const { db, clip } = withVideo();
    const squat = createExercise(db, {
      name: named('Goblet squat'),
      photoPath: 'media/photos/squat.jpg',
    });

    expect(setExerciseClip(db, squat.id, clip, named('Lunge'))).toBe('exercise-has-photo');

    expect(getExercise(db, squat.id)?.name).toBe('Goblet squat');
  });
});

describe('an Exercise never has both a Clip and a photo', () => {
  it('refuses a photo on an Exercise that has a Clip, and keeps the Clip', () => {
    const { db, clip } = withVideo();
    const squat = createExercise(db, { name: named('Goblet squat'), clip });

    expect(setExercisePhoto(db, squat.id, 'media/photos/squat.jpg')).toBe('exercise-has-clip');

    expect(getExercisePhoto(db, squat.id)).toBeUndefined();
    expect(getExerciseClip(db, squat.id)).toMatchObject({ startMs: 2_000, endMs: 9_000 });
  });

  it('refuses a Clip on an Exercise that has a photo, and keeps the photo', () => {
    const { db, clip } = withVideo();
    const squat = createExercise(db, {
      name: named('Goblet squat'),
      photoPath: 'media/photos/squat.jpg',
    });

    expect(setExerciseClip(db, squat.id, clip)).toBe('exercise-has-photo');

    expect(getExerciseClip(db, squat.id)).toBeUndefined();
    expect(getExercisePhoto(db, squat.id)).toBe('media/photos/squat.jpg');
  });

  it('refuses to create an Exercise with both', () => {
    const { db, clip } = withVideo();

    expect(() =>
      // @ts-expect-error An Exercise takes a Clip or a photo, not both.
      createExercise(db, {
        name: named('Goblet squat'),
        clip,
        photoPath: 'media/photos/squat.jpg',
      }),
    ).toThrow();
  });
});
