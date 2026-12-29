import Foundation

@objc(LateCafeView)
final class LateCafeView: SaverView {}

enum Here: DrawingKind {
  static let ink = SIMD3<Float>(0xff, 0xc6, 0x85) / 255
}
