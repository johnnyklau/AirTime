import { describe, expect, it } from '@jest/globals';

import { addSourceVideo, findUnreferencedMedia } from './index';
import { exercises } from './schema';
import { createTestDatabase } from './test-database';

describe('finding media files that no row refers to', () => {
  it('keeps every saved Source Video and returns the files left by an add that never saved', () => {
    const db = createTestDatabase();
    addSourceVideo(db, { relativePath: 'media/videos/a.mov', lengthMs: 10_000 });
    addSourceVideo(db, { relativePath: 'media/videos/b.mp4', lengthMs: 10_000 });

    const unreferenced = findUnreferencedMedia(db, [
      'media/videos/a.mov',
      'media/videos/c.partial',
      'media/videos/b.mp4',
      'media/videos/d.mov',
    ]);

    expect(unreferenced).toEqual(['media/videos/c.partial', 'media/videos/d.mov']);
  });

  it('keeps a photo that an Exercise shows', () => {
    const db = createTestDatabase();
    db.insert(exercises)
      .values({ name: 'Dead bug', photoRelativePath: 'media/photos/p.jpg' })
      .run();
    db.insert(exercises).values({ name: 'Chin tuck' }).run();

    expect(findUnreferencedMedia(db, ['media/photos/p.jpg', 'media/photos/q.jpg'])).toEqual([
      'media/photos/q.jpg',
    ]);
  });

  it('returns every file when nothing is saved', () => {
    expect(findUnreferencedMedia(createTestDatabase(), ['media/videos/a.mov'])).toEqual([
      'media/videos/a.mov',
    ]);
  });
});
