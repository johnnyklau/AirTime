## Before you call work done

Run `npm run verify` and make it pass. Then do the manual check for what you changed, as the `verify` skill in `.claude/skills/verify/SKILL.md` describes.

## Code layout

- `src/core/`: every rule in `GLOSSARY.md`, the Drizzle schema, and the migrations. It runs under Node in tests, so it imports no `react-native` or `expo-*` code.
- `src/database/`: opens SQLite on the device with `expo-sqlite` and runs the migrations. Only the root layout uses it.
- `src/media/`: copies picked files into app storage and deletes media files that no row refers to. Core gets and stores only paths relative to the document folder.
- `src/app/`: Expo Router screens. Screens reach data only through `@/core`.
- `modules/workout-position/`: the only code that changes a Workout's position (`docs/adr/0003-workout-position-has-one-writer.md`). `WorkoutPosition/` is a Swift package with two libraries. `WorkoutPosition` holds Next and Previous and the most recent Routine record, and imports no ActivityKit or WidgetKit. `WorkoutLiveActivity` holds what the Live Activity and the home screen widget show, and keeps every Live Activity in line with the shared state. `ios/` and `index.ts` are the Expo native module the app calls. Its start, end, Next and Previous also update the Live Activity and reload the widget, so the Workout operations in `src/core/` need no Live Activity or widget calls. `examples/` holds the shared Workout state JSON files that both the Swift tests and `src/core/shared-workout-state.test.ts` read, so a change to the state's shape changes the Swift types, the Zod schema, and the examples together. `examples/recent-routine/` does the same for the most recent Routine and `src/core/recent-routine.test.ts`. `examples/untouched/` pins the moment a Workout with no tap for 3 hours stops running, which both the Swift tests and `src/core/workouts.test.ts` check.
- `targets/`: native targets that `@bacons/apple-targets` adds at prebuild. `live-activity/` is the one widget extension, which holds the Live Activity and the home screen widget. apple-targets 5.0.0 supports one target of type `widget` per app, so add new widgets to its `WidgetBundle`, not as a new target. `_shared/` holds the Next and Previous intents, which apple-targets compiles into the app and into every target. `plugins/with-local-swift-package.js` links the Swift package's libraries into the targets that `app.json` lists for it. Never list the `AirTime` app target there: the app gets the package through the Expo module's pod, and linking it twice fails with duplicate symbols.

Lint enforces these import rules. Add packages with `npx expo install <package>`, so their versions match the Expo SDK.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for johnnyklau/AirTime, using the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses the five default triage labels (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
