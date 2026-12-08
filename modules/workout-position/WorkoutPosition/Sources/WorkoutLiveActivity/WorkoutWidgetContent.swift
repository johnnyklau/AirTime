import Foundation
import WorkoutPosition

/// What the home screen widget shows.
public enum WorkoutWidgetContent: Hashable, Sendable {
    /// A Workout is running: its current Entry, with Next and Previous.
    case workout(routineName: String, WorkoutActivityContent)
    /// No Workout is running: the most recent Routine, with a Start button.
    case start(RecentRoutine)
    /// No Workout was ever started.
    case createRoutine

    /// What the widget shows at `now`. A Workout that finished on its last Entry, or had no tap for
    /// more than 3 hours, counts as not running. The app saves it to History when it next opens, and
    /// the widget never ends it.
    public init(state: WorkoutState?, recentRoutine: RecentRoutine?, at now: Date) {
        if let state, let content = WorkoutActivityContent(state, workoutId: state.workoutId, at: now) {
            self = .workout(routineName: state.routineName, content)
        } else if let recentRoutine {
            self = .start(recentRoutine)
        } else {
            self = .createRoutine
        }
    }

    /// The deep link that a tap on the widget opens. Each path is a route in `src/app/(routines)/`.
    public var url: URL {
        switch self {
        case .workout: URL(string: "airtime://workout")!
        case .start(let routine): URL(string: "airtime://start-workout/\(routine.routineId)")!
        case .createRoutine: URL(string: "airtime://")!
        }
    }
}
