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

**Screens (`src/app/`, `src/components/`).** Run the app on the iOS simulator with `npx expo run:ios`. Go to the screen you changed. Take a screenshot with `xcrun simctl io booted screenshot <file>.png`, look at it, and report what it shows. A Release build hides errors that React Native and Expo Router throw only in development, so a screen seen only in a Release build is not checked. Say so in your report.

**Adding videos (`src/app/videos/index.tsx`, `src/media/`).** The simulator cannot pick videos without taps, so test on a physical iPhone with `npx expo run:ios --device`. Have at least five videos in Photos, one of them large or only in iCloud. Check each item:

- Tap Add. The picker lets you select several videos and numbers them in the order you tap them.
- Pick exactly one video. AirTime opens Mark Clips for it.
- Pick three videos. After the picker closes, the Videos tab shows "Preparing Media..." in gray at the top, readable in light and dark mode, and Add is dimmed. When it goes away, AirTime stays on the Videos tab, the three videos are listed, and the last one you tapped is at the top.
- Pick a large or iCloud video with two others. "Preparing Media..." stays until all three are listed.
- Cancel the picker. Nothing is added, and Add works again.
- Fill the iPhone until it has less free space than the next video needs, then pick several videos. AirTime shows Not enough space with how many it added, and only those are listed.
- Force-quit AirTime during "Preparing Media..." and open it again. Every listed video plays.

Report each item as passed or failed.

**Clip nudges (`src/components/clip-nudges.tsx`, `src/components/play-range.ts`).** The simulator cannot tap, so check on a physical iPhone with `npx expo run:ios --device`, a development build. Use a Source Video at least 10 seconds long. In Mark Clips, mark a start and an end a few seconds apart, then check each item:

- Start and End show times to the tenth of a second, and each has −1 s, −0.1 s, +0.1 s and +1 s.
- Tap +0.1 s on Start. Start goes up by 0.1. The video plays from about a second before the new start to about a second after it, starts muted, then stops on the new start.
- Tap each of the eight buttons once. Only the nudged time changes, by the step on the button, and each tap replays around the edge it moved.
- Tap several nudges quickly. Each tap restarts the preview around the latest time, and the video stops on it.
- Nudge Start until it is 0.1 s before End. +0.1 s and +1 s on Start, and −0.1 s and −1 s on End, are dimmed and do nothing.
- Mark a Clip that starts in the first second. −1 s on Start is dimmed. Nudge Start to 0:00.0. −0.1 s is dimmed too.
- Mark a Clip that ends in the last second of the video. +1 s on End is dimmed. Nudge End to the video's end. +0.1 s is dimmed too, and the preview stops on the last frame.
- The keyboard does not open on Mark end. Tap the name field. The keyboard opens and the field stays in view. Save. The Clip under Clips in this video shows the nudged times, and the Exercise plays the nudged range.
- Open that Exercise's Edit Clip. The same nudges and previews work there, and Set start here and Set end here still set the edge to where the video is. Save. The Exercise plays the new range.
- In the Videos tab, tap a Clip under its video. Edit Clip shows its name in a field. Change the name and Save. The Videos tab, the Exercises tab and every Routine using it show the new name, and its notes are unchanged.
- In Edit Clip, clear the name and Save. AirTime asks for a name and keeps the old one.

**Clip timeline and list (`src/components/clip-timeline.tsx`, `src/app/videos/[id].tsx`).** The simulator cannot tap, so check on a physical iPhone with `npx expo run:ios --device`, a development build. Use a Source Video at least 30 seconds long with no Clips. Check each item in light and in dark mode:

- Open Mark Clips. The video is paused at 0:00, the timeline under it has no segments, and there is no Clips in this video list.
- Mark start, play a few seconds, then pause. A highlighted segment runs from the start to the playhead and grows as the video plays. Mark end. The segment stays while you nudge and name, and follows each nudge.
- Save. The segment turns lighter, like every saved Clip, and the video carries on playing from the Clip's end. The playhead follows playback.
- Mark two more Clips, the second one earlier in the video than the first. Clips in this video lists all three in start order, each with its name, times, Start and End.
- Tap Start on a row. The video pauses on that Clip's start, and the playhead jumps there. Tap End. It pauses on the Clip's end.
- Tap the timeline near its left edge, middle and right edge. The video and the playhead move to that point each time.
- Drag along the timeline. The video follows your finger, and the page does not scroll while you drag.
- Go back and open Mark Clips again. The video is paused at the end of the latest-ending Clip, which is not the last one you marked, and all three Clips show on the timeline and in the list.
- Go back without marking a Clip. AirTime does not offer to add Exercises to a Routine. Open it again, mark one Clip, and leave. The offer lists only that Exercise.
- Tap a Clip's name in the list. Edit Clip opens. Change its end and name, Save, and go back. The timeline and the list show the new end and name.
- Open a video whose latest Clip ends at the video's end. Mark Clips opens paused on the last frame.

Report each item as passed or failed.

**Workout position package (`modules/workout-position/WorkoutPosition/`, `modules/workout-position/examples/`).** `npm run verify` is enough. A new rule needs a test in `WorkoutPosition/Tests/`. A change to the shared Workout state's shape also changes `src/core/shared-workout-state.ts` and the example files, and both test suites must pass.

**Workout position native module (`modules/workout-position/ios/`).** Rebuild with `npx expo run:ios`, as for native config below.

**Native config (`app.json`, a new package with native code).** Rebuild with `npx expo run:ios`. A JavaScript reload does not pick up native changes.

**Live Activity and widget (`targets/`, `plugins/`, `modules/workout-position/WorkoutPosition/Sources/WorkoutLiveActivity/`).** First prove that every target builds. Run `npx expo prebuild --platform ios --clean`, which you also need after adding, renaming or removing a file in a `_shared` folder. Then build for the simulator without a signing team:

```sh
xcodebuild -workspace ios/AirTime.xcworkspace -scheme AirTime -configuration Release \
  -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' \
  CODE_SIGN_IDENTITY=- CODE_SIGN_STYLE=Manual DEVELOPMENT_TEAM= build
```

Then test on a physical iPhone with `npx expo run:ios --device`, because the simulator cannot tap a Live Activity's buttons. Use a Routine with at least three Entries. Start a Workout, lock the phone, and check each item:

- A Live Activity appears on the lock screen. On an iPhone with a Dynamic Island, it also appears there when you go to the home screen.
- It shows the Routine name, the current Exercise, its Targets, and the position, such as 1 of 3.
- Previous is dimmed on the first Entry, and Next reads Finish on the last Entry.
- Next and Previous on the lock screen each move one Entry, and the Live Activity shows the new Exercise.
- Long-press the Dynamic Island. The expanded view shows the same Exercise and position, and its Next and Previous work.
- After a few lock screen taps, open AirTime. The Workout screen shows the same Entry as the Live Activity.
- Next and Previous in the app also move the Live Activity.
- Finish on the last Entry from the lock screen. The Live Activity disappears, and AirTime shows no running Workout when opened.
- Start a Workout and stop it from the app. The Live Activity disappears.
- Start a Workout, then start another from a different Routine and stop the first when asked. Only the new Workout's Live Activity shows.
- Turn off Live Activities for AirTime in Settings, then start a Workout. The Workout still starts, without a Live Activity.

Then check the home screen widget. Delete AirTime first, so no Workout was ever started, and reinstall it. Add a Routine with at least three Entries. Add the small and the medium AirTime widget to the home screen, and check each item on both sizes:

- Before any Workout, the widget shows **Create a routine**. Tap it. AirTime opens on the Routines tab.
- Start a Workout from the app. The widget shows the Routine name, the current Exercise, its Targets, and the position, such as 1 of 3.
- Previous is dimmed on the first Entry. On the last Entry, Next shows a checkmark, and on the medium widget it reads Finish.
- Next and Previous on the widget each move one Entry. The Live Activity shows the same Entry, and so does the Workout screen when you open AirTime.
- Next and Previous on the Live Activity and in the app also move the widget.
- Tap the widget outside its buttons. AirTime opens on the Workout screen.
- Finish on the last Entry from the widget. The widget shows the Routine's name with **Start**, and the Live Activity disappears. Open AirTime. History shows the Workout as finished.
- Tap **Start** on the widget. AirTime opens with that Workout started on its first Entry, and the Live Activity appears. Go back. The Routine and then the Routines tab are underneath.
- Remove every Entry from the most recent Routine, then tap **Start**. AirTime opens the Routine and says it has no Entries.
- Rename the most recent Routine in AirTime. The widget shows the new name with **Start**. Rename another Routine. The widget keeps the most recent one.
- Delete another Routine. The widget keeps the most recent one. Delete the most recent Routine. The widget shows **Create a routine**.

Then check a Workout left for more than 3 hours. In Settings, General, Date & Time, turn off Set Automatically so you can move the clock. Start a Workout of at least three Entries, tap Next once, and lock the phone. Check each item, then turn Set Automatically back on:

- Move the clock 2 hours 50 minutes ahead. The widget and the Live Activity still show the Workout on its second Entry, and Next moves both.
- Move the clock 3 hours 10 minutes past that tap. Tap Next on the Live Activity. The Entry does not change, and the Live Activity disappears.
- The widget shows the Routine's name with **Start**. If it still shows the Workout, tap Next on it. The Entry does not change, and it shows **Start**.
- Open AirTime. No Workout is running, and History shows the Workout as stopped early with 2 of its Entries reached.

Report each item as passed or failed.

**A shared file that cannot be read (`src/core/shared-files.ts`).** Check on the simulator, which lets you write the App Group files. Install a build of AirTime, start a Workout, and quit AirTime. Find the App Group folder with `xcrun simctl get_app_container booted com.feeshsushi.AirTime group.com.feeshsushi.AirTime`, then check each item:

- Write `{"workoutId": 1}` to `workout-state.json` in that folder and open AirTime. The Routines tab opens with no running Workout, and `workout-state.json` is gone.
- Write `{"routineId": 0}` to `recent-routine.json` and rename any Routine in AirTime. AirTime saves the name, and `recent-routine.json` is gone.

Report each item as passed or failed.
