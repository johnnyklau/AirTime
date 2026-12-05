import Foundation

/// The Routine of the most recently started Workout. The app saves it when a Workout starts, and
/// the widget offers to start it again. It lives in its own file, apart from the running Workout,
/// so starting and ending Workouts never write over it.
public struct RecentRoutine: Codable, Hashable, Sendable {
    public let routineId: Int
    public let routineName: String

    public init(routineId: Int, routineName: String) {
        self.routineId = routineId
        self.routineName = routineName
    }

    public init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        routineId = try container.decode(Int.self, forKey: .routineId)
        routineName = try container.decode(String.self, forKey: .routineName)
        guard routineId > 0 else {
            throw DecodingError.dataCorruptedError(
                forKey: .routineId, in: container, debugDescription: "A Routine id is above zero.")
        }
    }
}

public struct RecentRoutineStore: Sendable {
    public let fileURL: URL

    public init(fileURL: URL) {
        self.fileURL = fileURL
    }

    /// The most recent Routine, or `nil` when no Workout was ever started.
    public func read() throws -> RecentRoutine? {
        guard FileManager.default.fileExists(atPath: fileURL.path) else { return nil }
        return try JSONDecoder().decode(RecentRoutine.self, from: Data(contentsOf: fileURL))
    }

    /// Only the app writes this file, and an atomic write never leaves a reader half a file.
    public func save(_ routine: RecentRoutine) throws {
        try JSONEncoder().encode(routine).write(to: fileURL, options: sharedFileWritingOptions)
    }

    /// Deletes the record, as when its Routine is deleted. Clearing when there is none does nothing.
    public func clear() throws {
        guard FileManager.default.fileExists(atPath: fileURL.path) else { return }
        try FileManager.default.removeItem(at: fileURL)
    }
}

#if canImport(Darwin)
extension RecentRoutineStore {
    public static func appGroup() -> RecentRoutineStore? {
        appGroupFile(named: "recent-routine.json").map(RecentRoutineStore.init(fileURL:))
    }
}
#endif
