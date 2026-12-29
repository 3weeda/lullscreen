import Foundation

@objc(RecordsView)
final class RecordsView: SaverView {}

enum Here: DrawingKind {
  static let ink = SIMD3<Float>(0xff, 0xdf, 0xae) / 255
}
