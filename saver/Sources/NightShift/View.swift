import Foundation

@objc(NightShiftView)
final class NightShiftView: SaverView {}

enum Here: DrawingKind {
  static let ink = SIMD3<Float>(0xf4, 0xc9, 0x8c) / 255
}
