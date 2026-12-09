import { describe, expect, it } from '@jest/globals';

import { exercises, sourceVideos } from './schema';
import { createTestDatabase } from './test-database';

describe('an Exercise is shown by one Clip, by one photo, or by neither, never both', () => {
  function databaseWithSourceVideo() {
    const db = createTestDatabase();
    const [video] = db
      .insert(sourceVideos)
      .values({ relativePath: 'videos/reel.mp4', lengthMs: 30_000 })
      .returning()
      .all();
    return { db, sourceVideoId: video.id };
  }

  it('stores an Exercise with a Clip, one with a photo, and one with neither', () => {
    const { db, sourceVideoId } = databaseWithSourceVideo();

    db.insert(exercises)
      .values([
        { name: 'Goblet squat', sourceVideoId, clipStartMs: 2_000, clipEndMs: 9_000 },
        { name: 'Dead bug', photoRelativePath: 'photos/dead-bug.jpg' },
        { name: 'Chin tuck', notes: '10 slow reps' },
      ])
      .run();

    const names = db.select({ name: exercises.name }).from(exercises).all();
    expect(names.map((row) => row.name).sort()).toEqual(['Chin tuck', 'Dead bug', 'Goblet squat']);
  });

  it('rejects an Exercise with both a Clip and a photo', () => {
    const { db, sourceVideoId } = databaseWithSourceVideo();

    expect(() =>
      db
        .insert(exercises)
        .values({
          name: 'Goblet squat',
          sourceVideoId,
          clipStartMs: 2_000,
          clipEndMs: 9_000,
          photoRelativePath: 'photos/goblet-squat.jpg',
        })
        .run(),
    ).toThrow(/CHECK constraint failed: exercise_has_clip_or_photo_not_both/);
    expect(db.select().from(exercises).all()).toEqual([]);
  });
});
