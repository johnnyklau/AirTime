// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "WorkoutPosition",
    platforms: [.iOS(.v16), .macOS(.v13)],
    products: [
        .library(name: "WorkoutPosition", targets: ["WorkoutPosition"]),
        .library(name: "WorkoutLiveActivity", targets: ["WorkoutLiveActivity"]),
    ],
    targets: [
        .target(name: "WorkoutPosition"),
        .target(name: "WorkoutLiveActivity", dependencies: ["WorkoutPosition"]),
        .testTarget(name: "WorkoutPositionTests", dependencies: ["WorkoutPosition"]),
        .testTarget(name: "WorkoutLiveActivityTests", dependencies: ["WorkoutLiveActivity", "WorkoutPosition"]),
    ]
)
