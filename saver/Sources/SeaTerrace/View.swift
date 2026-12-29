import Foundation

@objc(SeaTerraceView)
final class SeaTerraceView: SaverView {}

enum Here: DrawingKind {
  static let ink = SIMD3<Float>(0xff, 0xe6, 0xb8) / 255
}
