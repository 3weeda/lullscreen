import Foundation

@objc(CountryTrainView)
final class CountryTrainView: SaverView {}

enum Here: DrawingKind {
  static let ink = SIMD3<Float>(0xff, 0xf0, 0xcf) / 255
  static let strips = true
}
