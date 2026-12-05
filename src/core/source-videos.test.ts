import { describe, expect, it } from '@jest/globals';

import {
  addEntry,
  addSourceVideo,
  addSourceVideos,
  type Clip,
  createExercise,
  createRoutine,
  type Database,
  deleteSourceVideo,
  findUnreferencedMedia,
  getExercise,
  getExerciseClip,
  getRoutine,
  getSourceVideo,
  listSourceVideos,
  listVideoClips,
  NotEnoughSpaceError,
  parseClip,
  parseExerciseName,
  parseRoutineName,
  resumePointMs,
  type SourceVideo,
} from './index';
import { createTestDatabase } from './test-database';

function clipIn(video: SourceVideo, startMs: number, endMs: number): Clip {
  const clip = parseClip(video, { startMs, endMs });
  if (typeof clip === 'string') throw new Error(`${startMs}–${endMs} is not a Clip: ${clip}`);
  return clip;
}

function exercise(db: Database, text: string, details: { notes?: string; clip?: Clip } = {}) {
  const name = parseExerciseName(text);
  if (!name) throw new Error(`"${text}" is not an Exercise name`);
  return createExercise(db, { name, ...details });
}

function routine(db: Database, text: string) {
  const name = parseRoutineName(text);
  if (!name) throw new Error(`"${text}" is not a Routine name`);
  return createRoutine(db, { name }).id;
}

function video(db: Database, relativePath: string, lengthMs = 30_000) {
  return addSourceVideo(db, { relativePath, lengthMs });
}

describe('listing Source Videos', () => {
  it('shows each Source Video, newest first, with the Exercises from its Clips in play order', () => {
    const db = createTestDatabase();
    const legs = video(db, 'media/videos/legs.mov');
    const core = video(db, 'media/videos/core.mov', 60_000);
    exercise(db, 'Lunge', { clip: clipIn(legs, 12_000, 20_000) });
    exercise(db, 'Dead bug', { clip: clipIn(core, 0, 9_000) });
    exercise(db, 'Goblet squat', { clip: clipIn(legs, 1_000, 8_000) });
    exercise(db, 'Chin tuck');

    expect(listSourceVideos(db)).toEqual([
      {
        id: core.id,
        relativePath: 'media/videos/core.mov',
        lengthMs: 60_000,
        exercises: [expect.objectContaining({ name: 'Dead bug', startMs: 0, endMs: 9_000 })],
      },
      {
        id: legs.id,
        relativePath: 'media/videos/legs.mov',
        lengthMs: 30_000,
        exercises: [
          expect.objectContaining({ name: 'Goblet squat', startMs: 1_000, endMs: 8_000 }),
          expect.objectContaining({ name: 'Lunge', startMs: 12_000, endMs: 20_000 }),
        ],
      },
    ]);
  });

  it('shows a Source Video with no Clips yet with no Exercises', () => {
    const db = createTestDatabase();
    video(db, 'media/videos/new.mov');

    expect(listSourceVideos(db)).toEqual([expect.objectContaining({ exercises: [] })]);
  });
});

describe("listing one Source Video's Clips", () => {
  it('lists only its Clips, in start order with ties by end, whatever order they were marked', () => {
    const db = createTestDatabase();
    const reel = video(db, 'media/videos/reel.mov', 60_000);
    const other = video(db, 'media/videos/other.mov');
    const lunge = exercise(db, 'Lunge', { clip: clipIn(reel, 20_000, 28_000) });
    const longSquat = exercise(db, 'Squat hold', { clip: clipIn(reel, 4_000, 30_000) });
    exercise(db, 'Plank', { clip: clipIn(other, 0, 10_000) });
    const squat = exercise(db, 'Squat', { clip: clipIn(reel, 4_000, 9_000) });
    exercise(db, 'Chin tuck');

    expect(listVideoClips(db, reel.id)).toEqual([
      { id: squat.id, name: 'Squat', startMs: 4_000, endMs: 9_000 },
      { id: longSquat.id, name: 'Squat hold', startMs: 4_000, endMs: 30_000 },
      { id: lunge.id, name: 'Lunge', startMs: 20_000, endMs: 28_000 },
    ]);
  });

  it('lists nothing for a Source Video with no Clips', () => {
    const db = createTestDatabase();
    const reel = video(db, 'media/videos/reel.mov');
    exercise(db, 'Plank', { clip: clipIn(video(db, 'media/videos/other.mov'), 0, 10_000) });

    expect(listVideoClips(db, reel.id)).toEqual([]);
  });
});

describe('where Mark Clips resumes', () => {
  it('resumes at the latest end among the Clips, which need not be the last to start', () => {
    expect(
      resumePointMs([
        { startMs: 2_000, endMs: 30_000 },
        { startMs: 10_000, endMs: 18_000 },
        { startMs: 26_000, endMs: 29_000 },
      ]),
    ).toBe(30_000);
  });

  it('resumes at 0:00 with no Clips', () => {
    expect(resumePointMs([])).toBe(0);
  });
});

describe('deleting a Source Video', () => {
  function withTwoVideos() {
    const db = createTestDatabase();
    const reel = video(db, 'media/videos/reel.mov');
    const other = video(db, 'media/videos/other.mov');
    const squat = exercise(db, 'Goblet squat', {
      notes: 'Heels down',
      clip: clipIn(reel, 0, 8_000),
    });
    const lunge = exercise(db, 'Lunge', { clip: clipIn(reel, 8_000, 15_000) });
    const plank = exercise(db, 'Plank', { clip: clipIn(other, 2_000, 12_000) });
    const legDay = routine(db, 'Leg day');
    addEntry(db, legDay, squat.id);
    addEntry(db, legDay, plank.id);
    addEntry(db, legDay, squat.id);
    return { db, reel, other, squat, lunge, plank, legDay };
  }

  it('keeps its Exercises with their name, notes and Entries, and without a Clip', () => {
    const { db, reel, squat, lunge, legDay } = withTwoVideos();

    deleteSourceVideo(db, reel.id);

    expect(getExercise(db, squat.id)).toEqual({
      id: squat.id,
      name: 'Goblet squat',
      notes: 'Heels down',
    });
    expect(getExercise(db, lunge.id)?.name).toBe('Lunge');
    expect(getExerciseClip(db, squat.id)).toBeUndefined();
    expect(getExerciseClip(db, lunge.id)).toBeUndefined();
    expect(getRoutine(db, legDay)?.entries.map((entry) => entry.exerciseName)).toEqual([
      'Goblet squat',
      'Plank',
      'Goblet squat',
    ]);
  });

  it('removes it from the list and leaves other Source Videos and their Clips alone', () => {
    const { db, reel, other, plank } = withTwoVideos();

    deleteSourceVideo(db, reel.id);

    expect(getSourceVideo(db, reel.id)).toBeUndefined();
    expect(listSourceVideos(db)).toEqual([
      expect.objectContaining({
        id: other.id,
        exercises: [expect.objectContaining({ name: 'Plank' })],
      }),
    ]);
    expect(getExerciseClip(db, plank.id)).toEqual({
      startMs: 2_000,
      endMs: 12_000,
      videoPath: 'media/videos/other.mov',
    });
  });

  it('leaves its file for the launch cleanup to delete', () => {
    const { db, reel } = withTwoVideos();
    const stored = ['media/videos/reel.mov', 'media/videos/other.mov'];

    deleteSourceVideo(db, reel.id);

    expect(findUnreferencedMedia(db, stored)).toEqual(['media/videos/reel.mov']);
  });
});

describe('adding several Source Videos at once', () => {
  /** Copies `picked/<name>` to `media/videos/<name>`, slower for earlier videos, and records each copy. */
  function fakeStorage({ unreadable = [] as string[], noSpaceFor = [] as string[] } = {}) {
    const copied: string[] = [];
    let pending = 3;
    async function copy(uri: string): Promise<string> {
      const name = uri.replace('picked/', '');
      await new Promise((resolve) => setTimeout(resolve, 5 * pending--));
      if (noSpaceFor.includes(name)) throw new NotEnoughSpaceError(900_000_000, 100_000_000);
      if (unreadable.includes(name)) throw new Error(`Cannot read ${uri}`);
      copied.push(name);
      return `media/videos/${name}`;
    }
    return { copy, copied };
  }

  const picked = (name: string, lengthMs: number | null = 30_000) => ({
    uri: `picked/${name}`,
    lengthMs,
  });

  function savedPaths(db: Database) {
    return listSourceVideos(db)
      .map((saved) => saved.relativePath)
      .reverse();
  }

  it('adds each picked video as a Source Video in the order picked', async () => {
    const db = createTestDatabase();
    const { copy } = fakeStorage();

    const result = await addSourceVideos(
      db,
      [picked('a.mov', 10_000), picked('b.mov', 20_000), picked('c.mov', 30_000)],
      copy,
    );

    expect(result).toEqual({
      added: [
        expect.objectContaining({ relativePath: 'media/videos/a.mov', lengthMs: 10_000 }),
        expect.objectContaining({ relativePath: 'media/videos/b.mov', lengthMs: 20_000 }),
        expect.objectContaining({ relativePath: 'media/videos/c.mov', lengthMs: 30_000 }),
      ],
      unreadable: 0,
    });
    expect(savedPaths(db)).toEqual([
      'media/videos/a.mov',
      'media/videos/b.mov',
      'media/videos/c.mov',
    ]);
  });

  it('adds the others when a video cannot be read, and counts the ones it could not add', async () => {
    const db = createTestDatabase();
    const { copy, copied } = fakeStorage({ unreadable: ['b.mov'] });

    const result = await addSourceVideos(
      db,
      [picked('a.mov'), picked('b.mov'), picked('no-length.mov', null), picked('c.mov')],
      copy,
    );

    expect(result.unreadable).toBe(2);
    expect(result.notEnoughSpace).toBeUndefined();
    expect(savedPaths(db)).toEqual(['media/videos/a.mov', 'media/videos/c.mov']);
    expect(copied).toEqual(['a.mov', 'c.mov']);
  });

  it('stops when the phone runs out of space and keeps the videos already added', async () => {
    const db = createTestDatabase();
    const { copy, copied } = fakeStorage({ noSpaceFor: ['b.mov'] });

    const result = await addSourceVideos(
      db,
      [picked('a.mov'), picked('b.mov'), picked('c.mov')],
      copy,
    );

    expect(result.added.map((added) => added.relativePath)).toEqual(['media/videos/a.mov']);
    expect(result.notEnoughSpace).toBeInstanceOf(NotEnoughSpaceError);
    expect(result.notEnoughSpace).toMatchObject({ neededBytes: 900_000_000, freeBytes: 100_000_000 });
    expect(savedPaths(db)).toEqual(['media/videos/a.mov']);
    expect(copied).toEqual(['a.mov']);
  });

  it('saves no Source Video for a video whose copy failed', async () => {
    const db = createTestDatabase();
    const { copy } = fakeStorage({ unreadable: ['a.mov'], noSpaceFor: ['b.mov'] });

    await addSourceVideos(db, [picked('a.mov'), picked('b.mov')], copy);

    expect(listSourceVideos(db)).toEqual([]);
  });
});
