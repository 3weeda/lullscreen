import Foundation

@objc(RainyStreetView)
final class RainyStreetView: SaverView {}

enum Here: DrawingKind {
  static let ink = SIMD3<Float>(0xff, 0xcf, 0x94) / 255
}
