# 3. Native code is the only writer of a Workout's position

During a Workout, the user moves between Entries from the app, the Live Activity, and the home screen widget. The Live Activity and the widget run native Swift code while the React Native app is not running. So the current position is stored in storage that the app and the widget share, and only one piece of Swift code changes it. The app's own Next and Previous buttons call that same Swift code through a native module. The app reads the position and never keeps its own copy.

We rejected two writers with a version number. The app could come back from the background and save an old position over taps made on the lock screen. A version number only detects that clash after it happens. One writer removes the clash, and the Next and Previous rules exist in one place instead of in both TypeScript and Swift.

Everything else about a Workout stays in TypeScript: starting it, ending it, the 3-hour automatic end, and writing History. Starting a Workout always happens in the app, because only the app in the foreground can start a Live Activity, and because starting copies the Routine from the app's database.
