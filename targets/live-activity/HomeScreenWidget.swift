import SwiftUI
import WidgetKit
import WorkoutLiveActivity
import WorkoutPosition

struct WorkoutWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "WorkoutWidget", provider: Provider()) { entry in
            WorkoutWidgetView(content: entry.content)
                .containerBackground(.fill.tertiary, for: .widget)
                .widgetURL(entry.content.url)
        }
        .configurationDisplayName("Workout")
        .description("Move through your Workout, or start your most recent Routine.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

struct WorkoutWidgetEntry: TimelineEntry {
    let date: Date
    let content: WorkoutWidgetContent
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> WorkoutWidgetEntry {
        WorkoutWidgetEntry(date: .now, content: .start(RecentRoutine(routineId: 1, routineName: "Leg day")))
    }

    func getSnapshot(in context: Context, completion: @escaping (WorkoutWidgetEntry) -> Void) {
        completion(context.isPreview ? placeholder(in: context) : entries().first!)
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<WorkoutWidgetEntry>) -> Void) {
        // The app and the Next and Previous intents reload the widget after every change.
        completion(Timeline(entries: entries(), policy: .never))
    }

    /// What the widget shows now and, for a running Workout, once it stops running untouched, since
    /// nothing reloads the widget then. Only reads the shared files. Ending a Workout and writing
    /// History happen in the app.
    private func entries() -> [WorkoutWidgetEntry] {
        let state = try? WorkoutStateStore.appGroup()?.read()
        let recentRoutine = try? RecentRoutineStore.appGroup()?.read()
        let now = Date.now
        var dates = [now]
        if let state, state.isRunning(at: now) { dates.append(state.stopsRunningAt) }
        return dates.map { date in
            WorkoutWidgetEntry(
                date: date,
                content: WorkoutWidgetContent(state: state, recentRoutine: recentRoutine, at: date))
        }
    }
}

struct WorkoutWidgetView: View {
    let content: WorkoutWidgetContent

    var body: some View {
        switch content {
        case let .workout(routineName, entry):
            RunningWorkoutView(routineName: routineName, entry: entry)
        case let .start(routine):
            StartView(routine: routine)
        case .createRoutine:
            CreateRoutineView()
        }
    }
}

private struct RunningWorkoutView: View {
    let routineName: String
    let entry: WorkoutActivityContent

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text(routineName).lineLimit(1)
                Spacer(minLength: 4)
                Text("\(entry.entryNumber) of \(entry.entryCount)").monospacedDigit()
            }
            .font(.caption)
            .foregroundStyle(.secondary)
            Text(entry.exerciseName)
                .font(.headline)
                .lineLimit(2)
            if !entry.targets.isEmpty {
                Text(entry.targets)
                    .font(.subheadline)
                    .lineLimit(1)
            }
            Spacer(minLength: 0)
            HStack(spacing: 8) {
                Button(intent: PreviousEntryIntent()) {
                    ControlLabel(title: "Previous", systemImage: "chevron.left")
                }
                .disabled(entry.isFirstEntry)
                Button(intent: NextEntryIntent()) {
                    ControlLabel(title: entry.isLastEntry ? "Finish" : "Next",
                                 systemImage: entry.isLastEntry ? "checkmark" : "chevron.right")
                }
                .buttonStyle(.borderedProminent)
            }
            .buttonStyle(.bordered)
            .font(.subheadline.weight(.semibold))
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

private struct StartView: View {
    let routine: RecentRoutine

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text("Most recent")
                .font(.caption)
                .foregroundStyle(.secondary)
            Text(routine.routineName)
                .font(.headline)
                .lineLimit(2)
            Spacer(minLength: 0)
            // The whole widget opens the start link, so this only looks like a button.
            Label("Start", systemImage: "play.fill")
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(.white)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 8)
                .background(.tint, in: Capsule())
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

private struct CreateRoutineView: View {
    var body: some View {
        VStack(spacing: 8) {
            Image(systemName: "plus.circle.fill")
                .font(.title)
                .foregroundStyle(.tint)
            Text("Create a routine")
                .font(.headline)
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

/// The small widget has room for the icon only.
private struct ControlLabel: View {
    let title: String
    let systemImage: String
    @Environment(\.widgetFamily) private var family

    var body: some View {
        Group {
            if family == .systemSmall {
                Label(title, systemImage: systemImage).labelStyle(.iconOnly)
            } else {
                Label(title, systemImage: systemImage)
            }
        }
        .frame(maxWidth: .infinity)
    }
}
