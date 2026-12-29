import Foundation

@objc(MorningKitchenView)
final class MorningKitchenView: SaverView {}

enum Here: DrawingKind {
  static let ink = SIMD3<Float>(0xff, 0xf0, 0xcf) / 255
}
