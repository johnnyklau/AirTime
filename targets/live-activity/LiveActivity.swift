import ActivityKit
import SwiftUI
import WidgetKit
import WorkoutLiveActivity

// apple-targets makes one widget extension per app, so the home screen widget lives here too.
@main
struct LiveActivityBundle: WidgetBundle {
    var body: some Widget {
        WorkoutLiveActivityWidget()
        WorkoutWidget()
    }
}

struct WorkoutLiveActivityWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: WorkoutActivityAttributes.self) { context in
            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Text(context.attributes.routineName)
                    Spacer()
                    PositionText(content: context.state)
                }
                .font(.subheadline)
                .foregroundStyle(.secondary)
                ExerciseText(content: context.state)
                Controls(content: context.state)
            }
            .padding()
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    PositionText(content: context.state)
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(context.attributes.routineName)
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(alignment: .leading, spacing: 8) {
                        ExerciseText(content: context.state)
                        Controls(content: context.state)
                    }
                }
            } compactLeading: {
                Image(systemName: "figure.strengthtraining.traditional")
            } compactTrailing: {
                Text("\(context.state.entryNumber)/\(context.state.entryCount)")
                    .monospacedDigit()
            } minimal: {
                Text("\(context.state.entryNumber)/\(context.state.entryCount)")
                    .monospacedDigit()
            }
        }
    }
}

private struct PositionText: View {
    let content: WorkoutActivityContent

    var body: some View {
        Text("\(content.entryNumber) of \(content.entryCount)").monospacedDigit()
    }
}

private struct ExerciseText: View {
    let content: WorkoutActivityContent

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(content.exerciseName)
                .font(.title2.bold())
                .lineLimit(2)
            if !content.targets.isEmpty {
                Text(content.targets).font(.headline)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

private struct Controls: View {
    let content: WorkoutActivityContent

    var body: some View {
        HStack(spacing: 12) {
            Button(intent: PreviousEntryIntent()) {
                Label("Previous", systemImage: "chevron.left").frame(maxWidth: .infinity)
            }
            .disabled(content.isFirstEntry)
            Button(intent: NextEntryIntent()) {
                Label(content.isLastEntry ? "Finish" : "Next", systemImage: content.isLastEntry ? "checkmark" : "chevron.right")
                    .frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
        }
        .buttonStyle(.bordered)
        .font(.headline)
    }
}
