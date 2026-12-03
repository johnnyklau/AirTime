import { describe, expect, it } from '@jest/globals';

import {
  createExercise,
  deleteExercise,
  editExercise,
  type ExerciseName,
  getExercise,
  listExercises,
  parseExerciseId,
  parseExerciseName,
} from './index';
import { createTestDatabase } from './test-database';

function named(text: string): ExerciseName {
  const name = parseExerciseName(text);
  if (!name) throw new Error(`"${text}" is not an Exercise name`);
  return name;
}

function libraryWith(...names: string[]) {
  const db = createTestDatabase();
  for (const name of names) createExercise(db, { name: named(name) });
  return db;
}

function namesIn(list: { name: string }[]) {
  return list.map((exercise) => exercise.name);
}

describe('creating an Exercise', () => {
  it('needs only a name, and lists it with empty notes', () => {
    const db = createTestDatabase();

    createExercise(db, { name: named('Chin tuck') });

    expect(listExercises(db)).toEqual([expect.objectContaining({ name: 'Chin tuck', notes: '' })]);
  });

  it('keeps the notes it was given', () => {
    const db = createTestDatabase();

    const created = createExercise(db, { name: named('Dead bug'), notes: '10 slow reps each side' });

    expect(getExercise(db, created.id)).toEqual({
      id: created.id,
      name: 'Dead bug',
      notes: '10 slow reps each side',
    });
  });

  it('trims spaces around the name and the notes', () => {
    const db = createTestDatabase();

    createExercise(db, { name: named('  Goblet squat  '), notes: '\n Heels down \n' });

    expect(listExercises(db)).toEqual([
      expect.objectContaining({ name: 'Goblet squat', notes: 'Heels down' }),
    ]);
  });

  it('refuses a blank name', () => {
    expect(parseExerciseName('')).toBeUndefined();
    expect(parseExerciseName('   ')).toBeUndefined();
  });
});

describe('editing an Exercise', () => {
  it('changes its name and notes and leaves other Exercises alone', () => {
    const db = libraryWith('Plank');
    const squat = createExercise(db, { name: named('Squat'), notes: 'Old note' });

    editExercise(db, squat.id, { name: named('Box squat'), notes: 'Sit back to the box' });

    expect(getExercise(db, squat.id)).toEqual({
      id: squat.id,
      name: 'Box squat',
      notes: 'Sit back to the box',
    });
    expect(namesIn(listExercises(db))).toEqual(['Box squat', 'Plank']);
  });

  it('can clear the notes', () => {
    const db = createTestDatabase();
    const squat = createExercise(db, { name: named('Squat'), notes: 'Old note' });

    editExercise(db, squat.id, { name: named('Squat'), notes: '' });

    expect(getExercise(db, squat.id)?.notes).toBe('');
  });
});

describe('deleting an Exercise', () => {
  it('removes it from the library and keeps the others', () => {
    const db = libraryWith('Plank', 'Lunge');
    const squat = createExercise(db, { name: named('Squat') });

    deleteExercise(db, squat.id);

    expect(getExercise(db, squat.id)).toBeUndefined();
    expect(namesIn(listExercises(db))).toEqual(['Lunge', 'Plank']);
  });
});

describe('the Exercise library', () => {
  it('is sorted by name, ignoring case', () => {
    const db = libraryWith('Squat', 'bench press', 'Deadlift', 'ab wheel');

    expect(namesIn(listExercises(db))).toEqual(['ab wheel', 'bench press', 'Deadlift', 'Squat']);
  });

  it('sorts numbers in names by their value', () => {
    const db = libraryWith('Stretch 10', 'Stretch 2', 'Stretch 1');

    expect(namesIn(listExercises(db))).toEqual(['Stretch 1', 'Stretch 2', 'Stretch 10']);
  });

  it('is empty before any Exercise exists', () => {
    expect(listExercises(createTestDatabase())).toEqual([]);
  });
});

describe('searching the Exercise library', () => {
  const db = libraryWith('Goblet squat', 'Plank', 'Split squat', 'Squat jump', 'Side plank');

  it('keeps only names that contain the search, ignoring case, still sorted by name', () => {
    expect(namesIn(listExercises(db, 'SQUAT'))).toEqual(['Goblet squat', 'Split squat', 'Squat jump']);
  });

  it('matches part of a word and ignores spaces around the search', () => {
    expect(namesIn(listExercises(db, '  lan '))).toEqual(['Plank', 'Side plank']);
  });

  it('matches names only, not notes', () => {
    const withNotes = createTestDatabase();
    createExercise(withNotes, { name: named('Plank'), notes: 'Squeeze glutes' });

    expect(listExercises(withNotes, 'glutes')).toEqual([]);
  });

  it('returns every Exercise for a blank search', () => {
    expect(listExercises(db, ' ')).toHaveLength(5);
  });

  it('returns nothing when no name matches', () => {
    expect(listExercises(db, 'deadlift')).toEqual([]);
  });
});

describe('reading an Exercise id from a route', () => {
  it('accepts the id of a saved Exercise', () => {
    const db = createTestDatabase();
    const plank = createExercise(db, { name: named('Plank') });

    const id = parseExerciseId(String(plank.id));

    expect(id && getExercise(db, id)?.name).toBe('Plank');
  });

  it('refuses text that is not a whole positive number', () => {
    for (const text of ['', 'new', '0', '-1', '1.5']) {
      expect(parseExerciseId(text)).toBeUndefined();
    }
  });
});
