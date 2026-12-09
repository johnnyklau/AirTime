# AirTime

AirTime is an offline iPhone app for following a workout routine at the gym. You add saved workout videos from Photos and mark the exercises you want as Clips. You then build Routines from those Exercises and step through a Routine from the lock screen. Everything stays on the phone. AirTime has no account and no server.

Version 1 is a rewrite. The first prototype is kept at the `v0-prototype` tag.

## Read first

- `GLOSSARY.md`: the domain words, such as Source Video, Clip, Exercise, Routine, Entry, Target, Workout, and History.
- `docs/adr/`: the decisions behind the design.
- `AGENTS.md`: the code layout and how to check a change.

## Develop

AirTime uses an Expo development build, not Expo Go, so you need Xcode and an iOS simulator.

```sh
npm install
npx expo run:ios
npm run verify
```

`npx expo run:ios` builds the app, installs it on the simulator, and starts the dev server. `npm run verify` runs the type check, lint, the core tests, and `swift test` for the Workout position package. CI runs it on every push.

The `ios/` folder is generated from `app.json` and is not in git.
