import Foundation
import WorkoutPosition

/// What a Workout's Live Activity shows: the current Exercise, its Targets, and the position.
public struct WorkoutActivityContent: Codable, Hashable, Sendable {
    public let exerciseName: String
    /// The Targets as a short line such as "3 × 12 · Hold 30 s", or "" when there are none.
    public let targets: String
    /// The current Entry, counted from 1.
    public let entryNumber: Int
    public let entryCount: Int

    public var isFirstEntry: Bool { entryNumber == 1 }
    public var isLastEntry: Bool { entryNumber == entryCount }

    /// What the Live Activity of the Workout `workoutId` shows at `now`, or `nil` when that Workout
    /// is not running, has finished, or has had no tap for more than 3 hours, so its Live Activity
    /// ends.
    public init?(_ state: WorkoutState?, workoutId: String, at now: Date) {
        guard let state, state.workoutId == workoutId, state.isRunning(at: now) else { return nil }
        let entry = state.entries[state.position]
        exerciseName = entry.exerciseName
        targets = entry.targets.summary
        entryNumber = state.position + 1
        entryCount = state.entries.count
    }
}

extension WorkoutState.Targets {
    /// Matches `describeTargets` in `src/components/describe-targets.ts`.
    var summary: String {
        var parts: [String] = []
        switch (sets, reps) {
        case let (sets?, reps?): parts.append("\(sets) × \(reps)")
        case let (sets?, nil): parts.append(sets == 1 ? "1 set" : "\(sets) sets")
        case let (nil, reps?): parts.append(reps == 1 ? "1 rep" : "\(reps) reps")
        case (nil, nil): break
        }
        if let holdSeconds { parts.append("Hold \(holdSeconds) s") }
        return parts.joined(separator: " · ")
    }
}
