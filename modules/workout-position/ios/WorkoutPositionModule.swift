import ExpoModulesCore
import WidgetKit
import WorkoutLiveActivity
import WorkoutPosition

public class WorkoutPositionModule: Module {
    public func definition() -> ModuleDefinition {
        Name("WorkoutPosition")

        Function("read") { () -> String? in
            try encode(try store().read())
        }

        // Every start and end of a Workout comes through here, so the Live Activity starts and
        // ends with it, and the widget shows it.
        Function("start") { (json: String) in
            try store().start(try JSONDecoder().decode(WorkoutState.self, from: Data(json.utf8)))
            sharedStateChanged(startLiveActivity: true)
        }

        Function("end") {
            try store().end()
            sharedStateChanged()
        }

        Function("next") { () -> String? in
            let state = try store().next()
            sharedStateChanged()
            return try encode(state)
        }

        Function("previous") { () -> String? in
            let state = try store().previous()
            sharedStateChanged()
            return try encode(state)
        }

        Function("readRecentRoutine") { () -> String? in
            try encode(try recentRoutineStore().read())
        }

        Function("saveRecentRoutine") { (json: String) in
            try recentRoutineStore().save(try JSONDecoder().decode(RecentRoutine.self, from: Data(json.utf8)))
            sharedStateChanged()
        }

        Function("clearRecentRoutine") {
            try recentRoutineStore().clear()
            sharedStateChanged()
        }
    }

    private func store() throws -> WorkoutStateStore {
        guard let store = WorkoutStateStore.appGroup() else { throw AppGroupUnavailableException() }
        return store
    }

    private func recentRoutineStore() throws -> RecentRoutineStore {
        guard let store = RecentRoutineStore.appGroup() else { throw AppGroupUnavailableException() }
        return store
    }

    private func encode(_ value: (some Encodable)?) throws -> String? {
        try value.map { String(decoding: try JSONEncoder().encode($0), as: UTF8.self) }
    }

    /// The Live Activity and the widget both show the shared files, so every change goes to both.
    private func sharedStateChanged(startLiveActivity: Bool = false) {
        Task { await WorkoutLiveActivities.sync(startIfMissing: startLiveActivity) }
        WidgetCenter.shared.reloadAllTimelines()
    }
}

final class AppGroupUnavailableException: Exception, @unchecked Sendable {
    override var reason: String {
        "The App Group \(WorkoutStateStore.appGroupIdentifier) is not available. Add it to the app's entitlements."
    }
}
