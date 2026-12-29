import Foundation

@objc(BreakfastView)
final class BreakfastView: SaverView {}

enum Here: DrawingKind {
  static let ink = SIMD3<Float>(0xff, 0xf0, 0xcf) / 255
}
