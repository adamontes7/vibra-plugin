// swift-tools-version: 5.10
import PackageDescription

let package = Package(
    name: "Steady",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [
        .executable(name: "Steady", targets: ["Steady"])
    ],
    targets: [
        .executableTarget(name: "Steady", path: "Sources/Steady")
    ]
)
