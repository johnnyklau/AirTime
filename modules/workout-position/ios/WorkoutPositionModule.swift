import ExpoModulesCore
import WorkoutLiveActivity
import WorkoutPosition

public class WorkoutPositionModule: Module {
    public func definition() -> ModuleDefinition {
        Name("WorkoutPosition")

        Function("read") { () -> String? in
            try encode(try store().read())
        }

        // Every start and end of a Workout comes through here, so the Live Activity starts and
        // ends with it.
        Function("start") { (json: String) in
            try store().start(try JSONDecoder().decode(WorkoutState.self, from: Data(json.utf8)))
            syncLiveActivities(startIfMissing: true)
        }

        Function("end") {
            try store().end()
            syncLiveActivities()
        }

        Function("next") { () -> String? in
            let state = try store().next()
            syncLiveActivities()
            return try encode(state)
        }

        Function("previous") { () -> String? in
            let state = try store().previous()
            syncLiveActivities()
            return try encode(state)
        }
    }

    private func store() throws -> WorkoutStateStore {
        guard let store = WorkoutStateStore.appGroup() else { throw AppGroupUnavailableException() }
        return store
    }

    private func encode(_ state: WorkoutState?) throws -> String? {
        try state.map { String(decoding: try JSONEncoder().encode($0), as: UTF8.self) }
    }

    private func syncLiveActivities(startIfMissing: Bool = false) {
        Task { await WorkoutLiveActivities.sync(startIfMissing: startIfMissing) }
    }
}

final class AppGroupUnavailableException: Exception, @unchecked Sendable {
    override var reason: String {
        "The App Group \(WorkoutStateStore.appGroupIdentifier) is not available. Add it to the app's entitlements."
    }
}
