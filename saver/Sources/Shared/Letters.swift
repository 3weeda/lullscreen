import CoreGraphics
import Foundation

/// Letters and figures as single strokes, from the web's shared/letters.json, and the words of the date.
struct Letters: Decodable {
  private struct Letter: Decodable { let w: CGFloat, lines: [[CGFloat]] }
  private let thick, gap: CGFloat
  private let letters: [String: Letter]
  private static func dot(_ z: CGFloat) -> [CGFloat] { [0.1, z, 0.1, z, 0.1, z + 0.02, 0.1, z + 0.02] }
  /// What only whole lines of words need.
  private static let others = [
    " ": Letter(w: 0.5, lines: []), ":": Letter(w: 0.2, lines: [dot(0.27), dot(0.71)]),
  ]

  /// Every character there is.
  var all: String { letters.keys.sorted().joined() }

  /// Strokes a word with its middle at x, z. A word wider than `most` is squeezed until it fits.
  /// `stretch` widens the letters but not the strokes.
  func stroke(
    _ word: String, in c: CGContext, x: CGFloat, z: CGFloat, height: CGFloat, most: CGFloat = .infinity,
    stretch: CGFloat = 1
  ) {
    let found = word.compactMap { letters[String($0)] ?? Self.others[String($0)] }
    guard !found.isEmpty else { return }
    let thick = thick * height
    let size = height - thick
    let wide = found.reduce(-gap) { $0 + $1.w + gap } * size
    let across = size * min(1, (most - thick) / max(wide, 1e-9))
    var left = x - wide / size / 2 * across
    c.setLineWidth(thick)
    for letter in found {
      for line in letter.lines {
        let p = stride(from: 0, to: line.count, by: 2).map {
          CGPoint(x: x + (left + line[$0] * across - x) * stretch, y: z + (0.5 - line[$0 + 1]) * size)
        }
        c.move(to: p[0])
        for i in stride(from: 1, to: p.count, by: 3) {
          c.addCurve(to: p[i + 2], control1: p[i], control2: p[i + 1])
        }
      }
      left += (letter.w + gap) * across
    }
    c.strokePath()
  }

  /// A black picture of one grey channel, ready for white strokes.
  static func canvas(_ width: Int, _ height: Int) -> CGContext? {
    guard
      let c = CGContext(
        data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
        space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue)
    else { return nil }
    c.setFillColor(gray: 0, alpha: 1)
    c.fill(CGRect(x: 0, y: 0, width: width, height: height))
    c.setStrokeColor(gray: 1, alpha: 1)
    c.setLineCap(.round)
    c.setLineJoin(.round)
    return c
  }
}

/// The time and the date in short words, as in the web's shared/hours.ts.
struct Words: Equatable {
  private static let days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]
  private static let months = [
    "JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
  ]
  /// Four characters; a space is an empty place.
  let figures: String
  let day, date, month, half: String

  init(_ t: DateComponents, twelve: Bool) {
    let (hour, minute) = (t.hour ?? 0, t.minute ?? 0)
    let h = twelve ? (hour % 12 == 0 ? 12 : hour % 12) : hour
    figures = (h < 10 ? (twelve ? " " : "0") : "") + "\(h)" + (minute < 10 ? "0" : "") + "\(minute)"
    day = Self.days[((t.weekday ?? 1) - 1) % 7]
    date = String(t.day ?? 1)
    month = Self.months[((t.month ?? 1) - 1) % 12]
    half = twelve ? (hour < 12 ? "AM" : "PM") : ""
  }
}
