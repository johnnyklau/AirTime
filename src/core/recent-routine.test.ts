import { describe, expect, it } from '@jest/globals';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { recentRoutineSchema } from './recent-routine';

const examples = join(__dirname, '../../modules/workout-position/examples/recent-routine');
const names = readdirSync(examples).filter((name) => name.endsWith('.json'));
const valid = names.filter((name) => !name.startsWith('invalid-'));
const invalid = names.filter((name) => name.startsWith('invalid-'));

function example(name: string): unknown {
  return JSON.parse(readFileSync(join(examples, name), 'utf8'));
}

describe('the most recent Routine examples that the Swift package also tests', () => {
  it('has the examples both sides expect', () => {
    expect(valid.sort()).toEqual(['leg-day.json']);
    expect(invalid.sort()).toEqual(['invalid-no-routine-name.json', 'invalid-routine-id-zero.json']);
  });

  it('reads the Routine id and name', () => {
    expect(recentRoutineSchema.parse(example('leg-day.json'))).toEqual({
      routineId: 4,
      routineName: 'Leg day',
    });
  });

  it.each(invalid)('rejects %s', (name) => {
    expect(recentRoutineSchema.safeParse(example(name)).success).toBe(false);
  });

  it('rejects a field that the Swift package would drop', () => {
    const withExtraField = { ...(example('leg-day.json') as object), entryCount: 3 };

    expect(recentRoutineSchema.safeParse(withExtraField).success).toBe(false);
  });
});
