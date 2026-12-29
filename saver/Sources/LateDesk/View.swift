import Foundation

@objc(LateDeskView)
final class LateDeskView: SaverView {}

enum Here: DrawingKind {
  static let ink = SIMD3<Float>(0xff, 0xe2, 0xae) / 255
}
