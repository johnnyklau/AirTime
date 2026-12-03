---
name: verify
description: Check that a change to AirTime works before you call it done. Use after any code change, before a commit or PR, or when asked to verify, test, or check the app.
---

# Verify a change

1. Run `npm run verify`. It runs the type check, lint, the core tests, and `swift test` for the Workout position package, and stops at the first failure. Fix every failure before you go on.
2. Pick the manual check by what changed. Run each one that applies.

## Manual checks

**Core module only (`src/core/`).** `npm run verify` is enough. A new rule needs a test in `src/core/` that creates its database with `createTestDatabase()`.

**Schema (`src/core/schema.ts`).** Run `npm run db:generate`, and commit the new file in `src/core/migrations/` with the schema change. Never edit a migration that is already committed.

**Screens (`src/app/`, `src/components/`).** Run the app on the iOS simulator with `npx expo run:ios`. Go to the screen you changed. Take a screenshot with `xcrun simctl io booted screenshot <file>.png`, look at it, and report what it shows.

**Workout position package (`modules/workout-position/WorkoutPosition/`, `modules/workout-position/examples/`).** `npm run verify` is enough. A new rule needs a test in `WorkoutPosition/Tests/`. A change to the shared Workout state's shape also changes `src/core/shared-workout-state.ts` and the example files, and both test suites must pass.

**Workout position native module (`modules/workout-position/ios/`).** Rebuild with `npx expo run:ios`, as for native config below.

**Native config (`app.json`, a new package with native code).** Rebuild with `npx expo run:ios`. A JavaScript reload does not pick up native changes.

**Live Activity and widget.** Test on a physical iPhone, because the simulator does not show real lock screen taps. Start a Workout, then check each item:

- The Live Activity shows the current Exercise, its Targets, and the position.
- Next and Previous on the Live Activity move one Entry.
- The widget shows the same Exercise and position as the Live Activity and the app.
- Next on the last Entry finishes the Workout, and the Live Activity ends.

Report each item as passed or failed.
