import Foundation
import Testing
import WorkoutPosition

let examples = URL(fileURLWithPath: #filePath)
    .deletingLastPathComponent()
    .appendingPathComponent("../../../examples")
    .standardizedFileURL

let tapTime = Date(timeIntervalSince1970: 1_796_324_400)
let tapTimeMs: Int64 = 1_796_324_400_000

func example(_ name: String) throws -> WorkoutState {
    try JSONDecoder().decode(WorkoutState.self, from: Data(contentsOf: examples.appendingPathComponent(name)))
}

func exampleNames() throws -> [String] {
    try FileManager.default.contentsOfDirectory(atPath: examples.path).filter { $0.hasSuffix(".json") }.sorted()
}

func canonicalJSON(_ data: Data) throws -> String {
    let object = try JSONSerialization.jsonObject(with: data)
    let sorted = try JSONSerialization.data(withJSONObject: object, options: [.sortedKeys])
    return String(decoding: sorted, as: UTF8.self)
}

@Suite struct Next {
    @Test(arguments: [
        ("first-entry.json", 1),
        ("middle-entry.json", 2),
    ])
    func movesForwardOneEntry(example name: String, to position: Int) throws {
        var state = try example(name)
        state.next(at: tapTime)
        #expect(state.position == position)
        #expect(state.finished == false)
        #expect(state.lastTapAtMs == tapTimeMs)
    }

    @Test func onTheLastEntryFinishesAndStaysOnTheLastEntry() throws {
        var state = try example("last-entry.json")
        state.next(at: tapTime)
        #expect(state.position == 2)
        #expect(state.finished == true)
        #expect(state.lastTapAtMs == tapTimeMs)
    }

    @Test func doesNothingOnceFinished() throws {
        let finished = try example("finished.json")
        var state = finished
        state.next(at: tapTime)
        #expect(state == finished)
    }
}

@Suite struct Previous {
    @Test(arguments: [
        ("first-entry.json", 0),
        ("middle-entry.json", 0),
        ("last-entry.json", 1),
    ])
    func movesBackOneEntryButNotBeforeTheFirst(example name: String, to position: Int) throws {
        var state = try example(name)
        state.previous(at: tapTime)
        #expect(state.position == position)
        #expect(state.finished == false)
        #expect(state.lastTapAtMs == tapTimeMs)
    }

    @Test func doesNothingOnceFinished() throws {
        let finished = try example("finished.json")
        var state = finished
        state.previous(at: tapTime)
        #expect(state == finished)
    }
}

/// `examples/untouched/three-hours.json`, which `src/core/workouts.test.ts` also reads, so both
/// sides stop a Workout at the same moment.
struct UntouchedLimit: Decodable {
    let workout: String
    let lastRunningAtMs: Int64
    let firstNotRunningAtMs: Int64

    static func example() throws -> UntouchedLimit {
        try JSONDecoder().decode(
            UntouchedLimit.self,
            from: Data(contentsOf: examples.appendingPathComponent("untouched/three-hours.json")))
    }
}

func date(ms: Int64) -> Date {
    Date(timeIntervalSince1970: TimeInterval(ms) / 1000)
}

@Suite struct UntouchedForMoreThanThreeHours {
    @Test func nextAndPreviousStillMoveAtExactlyThreeHours() throws {
        let limit = try UntouchedLimit.example()
        var state = try example(limit.workout)
        state.next(at: date(ms: limit.lastRunningAtMs))
        #expect(state.position == 2)
        state.previous(at: date(ms: limit.lastRunningAtMs))
        #expect(state.position == 1)
        #expect(state.lastTapAtMs == limit.lastRunningAtMs)
    }

    @Test func nextDoesNothing() throws {
        let limit = try UntouchedLimit.example()
        let untouched = try example(limit.workout)
        var state = untouched
        state.next(at: date(ms: limit.firstNotRunningAtMs))
        #expect(state == untouched)
    }

    @Test func previousDoesNothing() throws {
        let limit = try UntouchedLimit.example()
        let untouched = try example(limit.workout)
        var state = untouched
        state.previous(at: date(ms: limit.firstNotRunningAtMs))
        #expect(state == untouched)
    }

    @Test func theStoreKeepsTheWorkoutForTheAppToEnd() throws {
        let limit = try UntouchedLimit.example()
        let store = try Store().storeHolding(limit.workout)
        try store.next(at: date(ms: limit.firstNotRunningAtMs))
        try store.previous(at: date(ms: limit.firstNotRunningAtMs))
        #expect(try store.read() == (try example(limit.workout)))
    }
}

@Suite struct SharedStateFormat {
    @Test func everyValidExampleDecodesAndEncodesBackToTheSameJSON() throws {
        let valid = try exampleNames().filter { !$0.hasPrefix("invalid-") }
        #expect(valid.count == 4)
        for name in valid {
            let file = try Data(contentsOf: examples.appendingPathComponent(name))
            let encoded = try JSONEncoder().encode(try example(name))
            #expect(try canonicalJSON(encoded) == canonicalJSON(file), "\(name)")
        }
    }

    @Test func everyInvalidExampleIsRejected() throws {
        let invalid = try exampleNames().filter { $0.hasPrefix("invalid-") }
        #expect(invalid.count == 2)
        for name in invalid {
            #expect(throws: DecodingError.self, "\(name)") { try example(name) }
        }
    }
}

@Suite struct Store {
    func storeHolding(_ name: String?) throws -> WorkoutStateStore {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let file = folder.appendingPathComponent("workout-state.json")
        if let name {
            try FileManager.default.copyItem(at: examples.appendingPathComponent(name), to: file)
        }
        return WorkoutStateStore(fileURL: file)
    }

    @Test func savesEachTapSoTheNextReaderSeesIt() throws {
        let store = try storeHolding("first-entry.json")
        try store.next(at: tapTime)
        try store.next(at: tapTime)
        try store.previous(at: tapTime)
        let state = try #require(try store.read())
        #expect(state.position == 1)
        #expect(state.lastTapAtMs == tapTimeMs)
    }

    @Test func returnsTheStateItSaved() throws {
        let store = try storeHolding("middle-entry.json")
        let returned = try store.next(at: tapTime)
        #expect(returned == (try store.read()))
        #expect(returned?.position == 2)
    }

    @Test func startSavesTheWorkoutInPlaceOfTheRunningOne() throws {
        let store = try storeHolding("finished.json")
        let started = try example("first-entry.json")
        try store.start(started)
        #expect(try store.read() == started)
        try store.next(at: tapTime)
        #expect(try store.read()?.position == 1)
    }

    @Test func endDeletesTheWorkoutSoTapsDoNothing() throws {
        let store = try storeHolding("middle-entry.json")
        try store.end()
        #expect(try store.read() == nil)
        #expect(try store.next(at: tapTime) == nil)
        #expect(FileManager.default.fileExists(atPath: store.fileURL.path) == false)
        try store.end()
    }

    @Test func withNoWorkoutRunningReadsNothingAndCreatesNothing() throws {
        let store = try storeHolding(nil)
        #expect(try store.read() == nil)
        #expect(try store.next(at: tapTime) == nil)
        #expect(try store.previous(at: tapTime) == nil)
        #expect(FileManager.default.fileExists(atPath: store.fileURL.path) == false)
    }
}
