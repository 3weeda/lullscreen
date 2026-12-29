import CoreGraphics
import Metal

/// The date beside the time, and AM or PM under the two dots: the same as the web's date.ts and plate.ts.
final class Plate {
  private static let half = CGSize(width: 0.107, height: 0.037)  // of the clock's face, in metres
  private static let (width, height) = (2048, 708)

  private let letters: Letters
  private let rows: [String: [Float]]
  private var shown: [String: String]?
  private(set) var texture: MTLTexture?

  init(letters: Letters, rows: [String: [Float]]) { (self.letters, self.rows) = (letters, rows) }

  /// Writes the date again if it has changed.
  func write(_ w: Words, _ commands: MTLCommandBuffer) {
    let words = ["day": w.day, "date": w.date, "month": w.month, "half": w.half]
    guard words != shown, let c = Letters.canvas(Self.width, Self.height) else { return }
    c.scaleBy(
      x: CGFloat(Self.width) / Self.half.width / 2, y: CGFloat(Self.height) / Self.half.height / 2)
    c.translateBy(x: Self.half.width, y: Self.half.height)
    for (row, word) in words {
      guard let place = rows[row]?.map({ CGFloat($0) }) else { continue }
      letters.stroke(word, in: c, x: place[0], z: place[1], height: place[2])
    }
    // a new texture each time: the last frame may still be reading the old one
    guard let new = greyTexture(c, commands) else { return }
    (texture, shown) = (new, words)
  }
}
