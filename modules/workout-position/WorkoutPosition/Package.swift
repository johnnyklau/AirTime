// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "WorkoutPosition",
    platforms: [.iOS(.v16), .macOS(.v13)],
    products: [
        .library(name: "WorkoutPosition", targets: ["WorkoutPosition"]),
    ],
    targets: [
        .target(name: "WorkoutPosition"),
        .testTarget(name: "WorkoutPositionTests", dependencies: ["WorkoutPosition"]),
    ]
)
