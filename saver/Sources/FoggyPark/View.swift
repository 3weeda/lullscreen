import Foundation

@objc(FoggyParkView)
final class FoggyParkView: SaverView {}

enum Here: DrawingKind {
  static let ink = SIMD3<Float>(0xff, 0xd9, 0x9c) / 255
}
