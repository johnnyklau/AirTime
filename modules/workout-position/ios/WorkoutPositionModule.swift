import ExpoModulesCore
import WorkoutPosition

public class WorkoutPositionModule: Module {
    public func definition() -> ModuleDefinition {
        Name("WorkoutPosition")

        Function("read") { () -> String? in
            try encode(try store().read())
        }

        Function("start") { (json: String) in
            try store().start(try JSONDecoder().decode(WorkoutState.self, from: Data(json.utf8)))
        }

        Function("end") {
            try store().end()
        }

        Function("next") { () -> String? in
            try encode(try store().next())
        }

        Function("previous") { () -> String? in
            try encode(try store().previous())
        }
    }

    private func store() throws -> WorkoutStateStore {
        guard let store = WorkoutStateStore.appGroup() else { throw AppGroupUnavailableException() }
        return store
    }

    private func encode(_ state: WorkoutState?) throws -> String? {
        try state.map { String(decoding: try JSONEncoder().encode($0), as: UTF8.self) }
    }
}

final class AppGroupUnavailableException: Exception, @unchecked Sendable {
    override var reason: String {
        "The App Group \(WorkoutStateStore.appGroupIdentifier) is not available. Add it to the app's entitlements."
    }
}
