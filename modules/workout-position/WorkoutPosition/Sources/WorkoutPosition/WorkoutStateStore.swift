import Foundation

#if canImport(Glibc)
import Glibc
#endif

public struct WorkoutStateStore: Sendable {
    public enum Failure: Error, Equatable {
        case lockUnavailable(errno: Int32)
    }

    public let fileURL: URL

    public init(fileURL: URL) {
        self.fileURL = fileURL
    }

    public func read() throws -> WorkoutState? {
        guard FileManager.default.fileExists(atPath: fileURL.path) else { return nil }
        return try JSONDecoder().decode(WorkoutState.self, from: Data(contentsOf: fileURL))
    }

    /// Saves a new Workout in place of any that was running.
    public func start(_ state: WorkoutState) throws {
        try withExclusiveLock { try save(state) }
    }

    /// Deletes the running Workout. Ending when none is running does nothing.
    public func end() throws {
        try withExclusiveLock {
            guard FileManager.default.fileExists(atPath: fileURL.path) else { return }
            try FileManager.default.removeItem(at: fileURL)
        }
    }

    @discardableResult
    public func next(at now: Date = Date()) throws -> WorkoutState? {
        try update { $0.next(at: now) }
    }

    @discardableResult
    public func previous(at now: Date = Date()) throws -> WorkoutState? {
        try update { $0.previous(at: now) }
    }

    private func update(_ change: (inout WorkoutState) -> Void) throws -> WorkoutState? {
        try withExclusiveLock {
            guard var state = try read() else { return nil }
            change(&state)
            try save(state)
            return state
        }
    }

    private func save(_ state: WorkoutState) throws {
        #if canImport(Darwin)
        // The Live Activity and the widget read the file while the phone is locked.
        let options: Data.WritingOptions = [.atomic, .completeFileProtectionUntilFirstUserAuthentication]
        #else
        let options: Data.WritingOptions = .atomic
        #endif
        try JSONEncoder().encode(state).write(to: fileURL, options: options)
    }

    private func withExclusiveLock<T>(_ body: () throws -> T) throws -> T {
        let descriptor = open(fileURL.path + ".lock", O_CREAT | O_RDWR, 0o600)
        guard descriptor >= 0 else { throw Failure.lockUnavailable(errno: errno) }
        defer { close(descriptor) }
        guard flock(descriptor, LOCK_EX) == 0 else { throw Failure.lockUnavailable(errno: errno) }
        return try body()
    }
}

#if canImport(Darwin)
extension WorkoutStateStore {
    public static let appGroupIdentifier = "group.com.feeshsushi.AirTime"

    public static func appGroup() -> WorkoutStateStore? {
        FileManager.default
            .containerURL(forSecurityApplicationGroupIdentifier: appGroupIdentifier)
            .map { WorkoutStateStore(fileURL: $0.appendingPathComponent("workout-state.json")) }
    }
}
#endif
