import { describe, expect, it } from '@jest/globals';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { sharedWorkoutStateSchema } from './shared-workout-state';

const examples = join(__dirname, '../../modules/workout-position/examples');
const names = readdirSync(examples).filter((name) => name.endsWith('.json'));
const valid = names.filter((name) => !name.startsWith('invalid-'));
const invalid = names.filter((name) => name.startsWith('invalid-'));

function example(name: string): unknown {
  return JSON.parse(readFileSync(join(examples, name), 'utf8'));
}

describe('the shared Workout state examples that the Swift package also tests', () => {
  it('has the examples both sides expect', () => {
    expect(valid.sort()).toEqual([
      'finished.json',
      'first-entry.json',
      'last-entry.json',
      'middle-entry.json',
    ]);
    expect(invalid.sort()).toEqual(['invalid-no-entries.json', 'invalid-position-past-last.json']);
  });

  it.each(valid)('parses %s', (name) => {
    expect(sharedWorkoutStateSchema.safeParse(example(name)).success).toBe(true);
  });

  it.each(invalid)('rejects %s', (name) => {
    expect(sharedWorkoutStateSchema.safeParse(example(name)).success).toBe(false);
  });

  it('reads the start time, the position, the Entries and their Targets', () => {
    const state = sharedWorkoutStateSchema.parse(example('middle-entry.json'));

    expect(state.startedAtMs).toBe(1796317200000);
    expect(state.position).toBe(1);
    expect(state.finished).toBe(false);
    expect(state.entries.map((entry) => entry.exerciseName)).toEqual([
      'Goblet squat',
      'Side plank',
      'Chin tuck',
    ]);
    expect(state.entries.map((entry) => entry.exerciseId)).toEqual([3, 7, 12]);
    expect(state.entries[1].targets).toEqual({ sets: 2, holdSeconds: 30 });
    expect(state.entries[2].targets).toEqual({});
  });

  it('rejects a field that the Swift package would drop on its next write', () => {
    const withExtraField = { ...(example('first-entry.json') as object), pausedAtMs: 0 };

    expect(sharedWorkoutStateSchema.safeParse(withExtraField).success).toBe(false);
  });
});
