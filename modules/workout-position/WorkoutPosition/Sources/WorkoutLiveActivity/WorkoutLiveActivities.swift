#if os(iOS)
import ActivityKit
import Foundation
import WorkoutPosition

public struct WorkoutActivityAttributes: ActivityAttributes {
    public typealias ContentState = WorkoutActivityContent

    public let workoutId: String
    public let routineName: String
}

@available(iOS 16.2, *)
public enum WorkoutLiveActivities {
    /// Brings every Workout Live Activity in line with the shared Workout state. The running
    /// Workout's shows its current Entry, and every other one ends. With `startIfMissing`, it also
    /// starts one for the running Workout, which only the app in the foreground can do.
    public static func sync(startIfMissing: Bool = false) async {
        let state = try? WorkoutStateStore.appGroup()?.read()
        let now = Date()
        let activities = Activity<WorkoutActivityAttributes>.activities
        for activity in activities {
            if let content = WorkoutActivityContent(state, workoutId: activity.attributes.workoutId, at: now) {
                await activity.update(ActivityContent(state: content, staleDate: nil))
            } else {
                await activity.end(nil, dismissalPolicy: .immediate)
            }
        }
        guard startIfMissing, let state,
              let content = WorkoutActivityContent(state, workoutId: state.workoutId, at: now),
              !activities.contains(where: { $0.attributes.workoutId == state.workoutId })
        else { return }
        // Live Activities can be turned off in Settings. The Workout runs without one.
        _ = try? Activity.request(
            attributes: WorkoutActivityAttributes(workoutId: state.workoutId, routineName: state.routineName),
            content: ActivityContent(state: content, staleDate: nil))
    }
}
#endif
