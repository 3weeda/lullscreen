import Foundation

@objc(TechCornerView)
final class TechCornerView: SaverView {}

enum Here: DrawingKind {
  static let ink = SIMD3<Float>(0xff, 0xcf, 0x96) / 255
}
