import CoreGraphics
import Foundation
import Metal

/// The date beside the time, and AM or PM under the two dots: the same as web/src/date.ts and plate.ts.
final class Plate {
  private struct Letter: Decodable { let w: CGFloat, lines: [[CGFloat]] }
  private struct Letters: Decodable {
    let thick, gap: CGFloat
    let rows: [String: [CGFloat]]
    let letters: [String: Letter]
  }

  private static let days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]
  private static let months = [
    "JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
  ]
  private static let half = CGSize(width: 0.107, height: 0.037)  // of the clock's face, in metres
  private static let (width, height) = (2048, 708)

  private let data: Letters
  private var shown: [String: String]?
  private(set) var texture: MTLTexture?

  init(json: Data) throws { data = try JSONDecoder().decode(Letters.self, from: json) }

  /// Writes the date again if it has changed.
  func write(_ t: DateComponents, twelve: Bool, _ commands: MTLCommandBuffer) {
    let hour = t.hour ?? 0
    let words = [
      "day": Self.days[((t.weekday ?? 1) - 1) % 7], "date": String(t.day ?? 1),
      "month": Self.months[((t.month ?? 1) - 1) % 12],
      "half": twelve ? (hour < 12 ? "AM" : "PM") : "",
    ]
    guard words != shown, let picture = draw(words) else { return }
    let d = MTLTextureDescriptor.texture2DDescriptor(
      pixelFormat: .r8Unorm, width: Self.width, height: Self.height, mipmapped: true)
    // a new texture each time: the last frame may still be reading the old one
    guard let new = commands.device.makeTexture(descriptor: d),
      let blit = commands.makeBlitCommandEncoder()
    else { return }
    new.replace(
      region: MTLRegionMake2D(0, 0, Self.width, Self.height), mipmapLevel: 0,
      withBytes: picture.data!, bytesPerRow: picture.bytesPerRow)
    blit.generateMipmaps(for: new)
    blit.endEncoding()
    (texture, shown) = (new, words)
  }

  private func draw(_ words: [String: String]) -> CGContext? {
    guard
      let c = CGContext(
        data: nil, width: Self.width, height: Self.height, bitsPerComponent: 8, bytesPerRow: 0,
        space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue)
    else { return nil }
    c.setFillColor(gray: 0, alpha: 1)
    c.fill(CGRect(x: 0, y: 0, width: Self.width, height: Self.height))
    c.scaleBy(
      x: CGFloat(Self.width) / Self.half.width / 2, y: CGFloat(Self.height) / Self.half.height / 2)
    c.translateBy(x: Self.half.width, y: Self.half.height)
    c.setStrokeColor(gray: 1, alpha: 1)
    c.setLineCap(.round)
    c.setLineJoin(.round)
    for (row, word) in words {
      guard let place = data.rows[row] else { continue }
      let letters = word.compactMap { data.letters[String($0)] }
      let thick = data.thick * place[2]
      let size = place[2] - thick
      let wide = letters.reduce(-data.gap) { $0 + $1.w + data.gap }
      var left = place[0] - wide * size / 2
      c.setLineWidth(thick)
      for letter in letters {
        for line in letter.lines {
          let p = stride(from: 0, to: line.count, by: 2).map {
            CGPoint(x: left + line[$0] * size, y: place[1] + (0.5 - line[$0 + 1]) * size)
          }
          c.move(to: p[0])
          for i in stride(from: 1, to: p.count, by: 3) {
            c.addCurve(to: p[i + 2], control1: p[i], control2: p[i + 1])
          }
        }
        left += (letter.w + data.gap) * size
      }
      c.strokePath()
    }
    return c
  }
}
