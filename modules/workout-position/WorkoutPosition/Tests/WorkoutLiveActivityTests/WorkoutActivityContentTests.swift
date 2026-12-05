import Foundation
import Testing
import WorkoutLiveActivity
import WorkoutPosition

let examples = URL(fileURLWithPath: #filePath)
    .deletingLastPathComponent()
    .appendingPathComponent("../../../examples")
    .standardizedFileURL

let exampleWorkoutId = "4f9c2d1e-8b7a-4c3d-9e2f-1a2b3c4d5e6f"

/// An hour after the last tap of every example.
let duringTheWorkout = Date(timeIntervalSince1970: 1_796_324_400)

/// `examples/untouched/three-hours.json`, which `src/core/workouts.test.ts` also reads.
struct UntouchedLimit: Decodable {
    let workout: String
    let lastRunningAtMs: Int64
    let firstNotRunningAtMs: Int64

    var lastRunningAt: Date { Date(timeIntervalSince1970: TimeInterval(lastRunningAtMs) / 1000) }
    var firstNotRunningAt: Date { Date(timeIntervalSince1970: TimeInterval(firstNotRunningAtMs) / 1000) }

    static func example() throws -> UntouchedLimit {
        try JSONDecoder().decode(
            UntouchedLimit.self,
            from: Data(contentsOf: examples.appendingPathComponent("untouched/three-hours.json")))
    }
}

func example(_ name: String) throws -> WorkoutState {
    try JSONDecoder().decode(WorkoutState.self, from: Data(contentsOf: examples.appendingPathComponent(name)))
}

/// A running Workout of one Entry with these Targets, as the app writes it.
func workout(targets: String) throws -> WorkoutState {
    let json = """
        {"workoutId": "w", "routineName": "Physio", "startedAtMs": 0, "position": 0, "lastTapAtMs": 1796320800000,
         "finished": false, "entries": [{"exerciseId": 1, "exerciseName": "Chin tuck", "targets": \(targets)}]}
        """
    return try JSONDecoder().decode(WorkoutState.self, from: Data(json.utf8))
}

@Suite struct WorkoutActivityContentForTheRunningWorkout {
    @Test func showsTheFirstEntry() throws {
        let content = try #require(WorkoutActivityContent(try example("first-entry.json"), workoutId: exampleWorkoutId, at: duringTheWorkout))
        #expect(content.exerciseName == "Goblet squat")
        #expect(content.targets == "3 × 12")
        #expect(content.entryNumber == 1)
        #expect(content.entryCount == 3)
        #expect(content.isFirstEntry)
        #expect(!content.isLastEntry)
    }

    @Test func showsAMiddleEntry() throws {
        let content = try #require(WorkoutActivityContent(try example("middle-entry.json"), workoutId: exampleWorkoutId, at: duringTheWorkout))
        #expect(content.exerciseName == "Side plank")
        #expect(content.targets == "2 sets · Hold 30 s")
        #expect(content.entryNumber == 2)
        #expect(content.entryCount == 3)
        #expect(!content.isFirstEntry)
        #expect(!content.isLastEntry)
    }

    @Test func showsTheLastEntryWithNoTargets() throws {
        let content = try #require(WorkoutActivityContent(try example("last-entry.json"), workoutId: exampleWorkoutId, at: duringTheWorkout))
        #expect(content.exerciseName == "Chin tuck")
        #expect(content.targets == "")
        #expect(content.entryNumber == 3)
        #expect(content.isLastEntry)
    }

    @Test(arguments: [
        (#"{"reps": 1}"#, "1 rep"),
        (#"{"reps": 10}"#, "10 reps"),
        (#"{"sets": 1}"#, "1 set"),
        (#"{"sets": 1, "reps": 8, "holdSeconds": 5}"#, "1 × 8 · Hold 5 s"),
        (#"{"holdSeconds": 45}"#, "Hold 45 s"),
    ])
    func describesTheTargets(targets: String, as line: String) throws {
        let content = try #require(WorkoutActivityContent(try workout(targets: targets), workoutId: "w", at: duringTheWorkout))
        #expect(content.targets == line)
    }
}

@Suite struct WorkoutActivityContentEndsTheLiveActivity {
    @Test func whenNoWorkoutIsRunning() {
        #expect(WorkoutActivityContent(nil, workoutId: exampleWorkoutId, at: duringTheWorkout) == nil)
    }

    @Test func whenTheWorkoutFinished() throws {
        #expect(WorkoutActivityContent(try example("finished.json"), workoutId: exampleWorkoutId, at: duringTheWorkout) == nil)
    }

    @Test func whenTheWorkoutIsUntouchedForMoreThanThreeHours() throws {
        let limit = try UntouchedLimit.example()
        let state = try example(limit.workout)
        #expect(WorkoutActivityContent(state, workoutId: exampleWorkoutId, at: limit.lastRunningAt) != nil)
        #expect(WorkoutActivityContent(state, workoutId: exampleWorkoutId, at: limit.firstNotRunningAt) == nil)
    }

    @Test func whenAnotherWorkoutIsRunning() throws {
        #expect(WorkoutActivityContent(try example("middle-entry.json"), workoutId: "an-earlier-workout", at: duringTheWorkout) == nil)
    }
}
