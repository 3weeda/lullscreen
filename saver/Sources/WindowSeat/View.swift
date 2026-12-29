import Foundation

@objc(WindowSeatView)
final class WindowSeatView: SaverView {}

enum Here: DrawingKind {
  static let ink = SIMD3<Float>(0xff, 0xdc, 0xa4) / 255
  static let strips = true
}
