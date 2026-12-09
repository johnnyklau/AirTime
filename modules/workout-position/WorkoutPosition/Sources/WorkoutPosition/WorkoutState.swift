import Foundation

public struct WorkoutState: Codable, Equatable, Sendable {
    public struct Entry: Codable, Equatable, Sendable {
        public let exerciseId: Int
        public let exerciseName: String
        public let targets: Targets
    }

    public struct Targets: Codable, Equatable, Sendable {
        public let sets: Int?
        public let reps: Int?
        public let holdSeconds: Int?
    }

    public let workoutId: String
    public let routineName: String
    public let startedAtMs: Int64
    public let entries: [Entry]
    public private(set) var position: Int
    public private(set) var lastTapAtMs: Int64
    public private(set) var finished: Bool

    /// A Workout with no tap for longer than this is no longer running. Matches `untouchedLimitMs` in
    /// `src/core/workouts.ts`, where the app ends it as stopped early.
    public static let untouchedLimitMs: Int64 = 3 * 60 * 60 * 1000

    /// Whether Next and Previous still move this Workout at `now`. One that finished or was left
    /// untouched stays as it is until the app ends it.
    public func isRunning(at now: Date) -> Bool {
        !finished && Self.milliseconds(since1970: now) - lastTapAtMs <= Self.untouchedLimitMs
    }

    /// When this Workout stops running if nobody taps it. It is a second past the limit, so rounding
    /// to milliseconds never lands on the limit itself.
    public var stopsRunningAt: Date {
        Date(timeIntervalSince1970: TimeInterval(lastTapAtMs + Self.untouchedLimitMs) / 1000 + 1)
    }

    public mutating func next(at now: Date) {
        guard isRunning(at: now) else { return }
        if position == entries.count - 1 {
            finished = true
        } else {
            position += 1
        }
        lastTapAtMs = Self.milliseconds(since1970: now)
    }

    public mutating func previous(at now: Date) {
        guard isRunning(at: now) else { return }
        position = max(position - 1, 0)
        lastTapAtMs = Self.milliseconds(since1970: now)
    }

    public init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        workoutId = try container.decode(String.self, forKey: .workoutId)
        routineName = try container.decode(String.self, forKey: .routineName)
        startedAtMs = try container.decode(Int64.self, forKey: .startedAtMs)
        entries = try container.decode([Entry].self, forKey: .entries)
        position = try container.decode(Int.self, forKey: .position)
        lastTapAtMs = try container.decode(Int64.self, forKey: .lastTapAtMs)
        finished = try container.decode(Bool.self, forKey: .finished)

        guard !entries.isEmpty else {
            throw DecodingError.dataCorruptedError(
                forKey: .entries, in: container, debugDescription: "A Workout has at least one Entry.")
        }
        guard entries.indices.contains(position) else {
            throw DecodingError.dataCorruptedError(
                forKey: .position, in: container,
                debugDescription: "Position \(position) is outside the \(entries.count) Entries.")
        }
    }

    private static func milliseconds(since1970 date: Date) -> Int64 {
        Int64((date.timeIntervalSince1970 * 1000).rounded(.down))
    }
}
