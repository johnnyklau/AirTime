import AppIntents
import WidgetKit
import WorkoutLiveActivity
import WorkoutPosition

// apple-targets compiles `targets/_shared` into the app and into every target, so the Live
// Activity and the widget run the same intents. A LiveActivityIntent runs in the app's process.

@available(iOS 17, *)
struct NextEntryIntent: LiveActivityIntent {
    static let title: LocalizedStringResource = "Next Entry"

    func perform() async throws -> some IntentResult {
        try WorkoutStateStore.appGroup()?.next()
        await WorkoutLiveActivities.sync()
        WidgetCenter.shared.reloadAllTimelines()
        return .result()
    }
}

@available(iOS 17, *)
struct PreviousEntryIntent: LiveActivityIntent {
    static let title: LocalizedStringResource = "Previous Entry"

    func perform() async throws -> some IntentResult {
        try WorkoutStateStore.appGroup()?.previous()
        await WorkoutLiveActivities.sync()
        WidgetCenter.shared.reloadAllTimelines()
        return .result()
    }
}
