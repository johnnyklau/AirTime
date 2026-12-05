import Foundation
import Testing
import WorkoutLiveActivity
import WorkoutPosition

let legDay = RecentRoutine(routineId: 4, routineName: "Leg day")

@Suite struct WorkoutWidgetContentDuringAWorkout {
    @Test func showsTheCurrentEntryAndOpensTheWorkout() throws {
        let content = WorkoutWidgetContent(state: try example("middle-entry.json"), recentRoutine: legDay, at: duringTheWorkout)
        guard case let .workout(routineName, entry) = content else {
            Issue.record("Expected the running Workout, got \(content)")
            return
        }
        #expect(routineName == "Leg day")
        #expect(entry.exerciseName == "Side plank")
        #expect(entry.targets == "2 sets · Hold 30 s")
        #expect(entry.entryNumber == 2)
        #expect(entry.entryCount == 3)
        #expect(content.url.absoluteString == "airtime://workout")
    }

    @Test func showsTheWorkoutEvenWithNoRecentRoutineSaved() throws {
        let content = WorkoutWidgetContent(state: try example("first-entry.json"), recentRoutine: nil, at: duringTheWorkout)
        guard case .workout = content else {
            Issue.record("Expected the running Workout, got \(content)")
            return
        }
    }
}

@Suite struct WorkoutWidgetContentWithNoWorkoutRunning {
    @Test func offersToStartTheMostRecentRoutine() {
        let content = WorkoutWidgetContent(state: nil, recentRoutine: legDay, at: duringTheWorkout)
        #expect(content == .start(legDay))
        #expect(content.url.absoluteString == "airtime://start-workout/4")
    }

    @Test func treatsAFinishedWorkoutAsNotRunning() throws {
        let content = WorkoutWidgetContent(state: try example("finished.json"), recentRoutine: legDay, at: duringTheWorkout)
        #expect(content == .start(legDay))
    }

    @Test func treatsAWorkoutUntouchedForMoreThanThreeHoursAsNotRunning() throws {
        let limit = try UntouchedLimit.example()
        let state = try example(limit.workout)
        guard case .workout = WorkoutWidgetContent(state: state, recentRoutine: legDay, at: limit.lastRunningAt) else {
            Issue.record("Expected the running Workout at exactly 3 hours")
            return
        }
        #expect(WorkoutWidgetContent(state: state, recentRoutine: legDay, at: limit.firstNotRunningAt) == .start(legDay))
    }

    @Test func offersStartWhenTheRunningWorkoutStopsRunningWithNoReload() throws {
        let state = try example("middle-entry.json")
        #expect(state.stopsRunningAt > duringTheWorkout)
        #expect(WorkoutWidgetContent(state: state, recentRoutine: legDay, at: state.stopsRunningAt) == .start(legDay))
    }

    @Test func offersToCreateARoutineBeforeTheFirstWorkout() {
        let content = WorkoutWidgetContent(state: nil, recentRoutine: nil, at: duringTheWorkout)
        #expect(content == .createRoutine)
        #expect(content.url.absoluteString == "airtime://")
    }

    @Test func offersToCreateARoutineWhenTheOnlyWorkoutFinishedWithNoRecentRoutine() throws {
        let content = WorkoutWidgetContent(state: try example("finished.json"), recentRoutine: nil, at: duringTheWorkout)
        #expect(content == .createRoutine)
    }
}
