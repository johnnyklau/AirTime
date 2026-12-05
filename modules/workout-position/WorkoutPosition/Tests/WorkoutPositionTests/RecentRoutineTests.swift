import Foundation
import Testing
import WorkoutPosition

let recentRoutineExamples = examples.appendingPathComponent("recent-routine")

func recentRoutineExample(_ name: String) throws -> RecentRoutine {
    try JSONDecoder().decode(
        RecentRoutine.self, from: Data(contentsOf: recentRoutineExamples.appendingPathComponent(name)))
}

func recentRoutineExampleNames() throws -> [String] {
    try FileManager.default.contentsOfDirectory(atPath: recentRoutineExamples.path)
        .filter { $0.hasSuffix(".json") }.sorted()
}

@Suite struct RecentRoutineFormat {
    @Test func readsTheRoutineIdAndName() throws {
        let routine = try recentRoutineExample("leg-day.json")
        #expect(routine.routineId == 4)
        #expect(routine.routineName == "Leg day")
    }

    @Test func everyValidExampleEncodesBackToTheSameJSON() throws {
        let valid = try recentRoutineExampleNames().filter { !$0.hasPrefix("invalid-") }
        #expect(valid == ["leg-day.json"])
        for name in valid {
            let file = try Data(contentsOf: recentRoutineExamples.appendingPathComponent(name))
            let encoded = try JSONEncoder().encode(try recentRoutineExample(name))
            #expect(try canonicalJSON(encoded) == canonicalJSON(file), "\(name)")
        }
    }

    @Test func everyInvalidExampleIsRejected() throws {
        let invalid = try recentRoutineExampleNames().filter { $0.hasPrefix("invalid-") }
        #expect(invalid == ["invalid-no-routine-name.json", "invalid-routine-id-zero.json"])
        for name in invalid {
            #expect(throws: DecodingError.self, "\(name)") { try recentRoutineExample(name) }
        }
    }
}

@Suite struct RecentRoutineStoreFile {
    func emptyStore() throws -> RecentRoutineStore {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        return RecentRoutineStore(fileURL: folder.appendingPathComponent("recent-routine.json"))
    }

    @Test func readsNothingBeforeTheFirstWorkout() throws {
        #expect(try emptyStore().read() == nil)
    }

    @Test func readsBackTheLastRoutineSaved() throws {
        let store = try emptyStore()
        try store.save(try recentRoutineExample("leg-day.json"))
        let rehab = RecentRoutine(routineId: 9, routineName: "Rehab")
        try store.save(rehab)
        #expect(try store.read() == rehab)
    }

    @Test func readsNothingOnceCleared() throws {
        let store = try emptyStore()
        try store.save(try recentRoutineExample("leg-day.json"))
        try store.clear()
        #expect(try store.read() == nil)
        try store.clear()
    }
}
