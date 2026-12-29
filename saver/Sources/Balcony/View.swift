import Foundation

@objc(BalconyView)
final class BalconyView: SaverView {}

enum Here: DrawingKind {
  static let ink = SIMD3<Float>(0xff, 0xc9, 0xa2) / 255
}
