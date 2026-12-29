import Foundation

@objc(RooftopView)
final class RooftopView: SaverView {}

enum Here: DrawingKind {
  static let ink = SIMD3<Float>(0xff, 0xc9, 0xb8) / 255
}
