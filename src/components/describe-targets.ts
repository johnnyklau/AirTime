/** An Entry's Targets, or a Workout Entry's, which leaves out the Targets it does not have. */
type Targets = { sets?: number | null; reps?: number | null; holdSeconds?: number | null };

function count(value: number, one: string, many: string) {
  return `${value} ${value === 1 ? one : many}`;
}

/** The Targets as a short line such as "3 × 12 · Hold 30 s", or "" when there are none. */
export function describeTargets({ sets, reps, holdSeconds }: Targets): string {
  const parts: string[] = [];
  if (sets && reps) parts.push(`${sets} × ${reps}`);
  else if (sets) parts.push(count(sets, 'set', 'sets'));
  else if (reps) parts.push(count(reps, 'rep', 'reps'));
  if (holdSeconds) parts.push(`Hold ${holdSeconds} s`);
  return parts.join(' · ');
}
