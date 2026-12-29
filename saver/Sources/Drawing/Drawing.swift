import CoreGraphics
import Foundation
import Metal

private struct Info: Decodable {
  struct Clock: Decodable { let half: [Float], rows: [String: [Float]] }
  struct Camera: Decodable { let halfWidth, halfHeight: Float }
  let clock: Clock, camera: Camera
  let face: [Float]
}

/// What one drawing has of its own. Each saver has a `Here` that says so.
protocol DrawingKind {
  /// The colour of the words on its clock, as in the web's index.ts of the scene.
  static var ink: SIMD3<Float> { get }
  /// Whether land passes by outside.
  static var strips: Bool { get }
}
extension DrawingKind { static var strips: Bool { false } }

/// The scene that this saver shows.
typealias ThisScene = Drawing

/// One drawing in which things move: the same as the web's shared/drawing-build.ts. How it moves is the
/// website's own drawing.glsl, which drawingShaders reads as Metal.
final class Drawing: SaverScene {
  private static let own = ["base", "parts", "cut", "soft", "more"]
  static let pictures = own + (Here.strips ? ["hills", "fields"] : [])
  static let pipes: [Pipe] = [("drawing", "flatVertex", "drawingFragment", .none)]
  static func shaders(_ resources: URL) throws -> String {
    let look = try String(contentsOf: resources.appendingPathComponent("drawing.glsl"), encoding: .utf8)
    return drawingShaders.replacingOccurrences(of: "@LOOK@", with: look)
  }

  private let info: Info
  private let plate: DrawingPlate
  private let sheet: Mesh
  private var seconds = 0.0

  init(_ kit: Kit) throws {
    info = try JSONDecoder().decode(Info.self, from: kit.file("scene.json"))
    plate = DrawingPlate(letters: kit.letters, half: info.clock.half, rows: info.clock.rows)
    // taller than the drawing, for screens held upright
    let (w, h) = (info.camera.halfWidth, info.camera.halfHeight * 6)
    sheet = kit.upright(-w, w, 0, -h, h)
  }

  func move(_ dt: Float, _ words: Words, _ commands: MTLCommandBuffer) {
    seconds += Double(dt)
    plate.write(words, dt, commands)
  }

  var numbers: [Float] {
    let f = info.face
    // the slow movements begin again after six hours, the fast ones after ten minutes
    let times = [seconds.truncatingRemainder(dividingBy: 21600), seconds.truncatingRemainder(dividingBy: 600)]
    return times.map { Float($0) } + [info.camera.halfWidth, info.camera.halfHeight]
      + [Here.ink.x, Here.ink.y, Here.ink.z, 0] + [f[0], f[1], f[2], 0, f[3], f[4], f[5], 0, f[6], f[7], f[8], 0]
  }

  func paint(_ p: Painter) {
    var all = Self.own.map { p.pictures[$0] }
    // every slot has a picture, also where a drawing has none of its own
    all += [p.pictures["hills"] ?? p.pictures["base"], p.pictures["fields"] ?? p.pictures["base"], plate.texture]
    p.flat("drawing", all, on: sheet)
  }
}

/// The rows of the clock, white on black: the web's shared/words.ts and plate.ts.
final class DrawingPlate {
  private static let fade: Float = 0.5  // seconds in which one minute turns into the next
  private let letters: Letters
  private let half: CGSize
  private let rows: [String: [Float]]
  private var from: [String] = []
  private var to: [String]?
  private var k: Float = 1
  private(set) var texture: MTLTexture?

  init(letters: Letters, half: [Float], rows: [String: [Float]]) {
    self.letters = letters
    self.half = CGSize(width: CGFloat(half[0]), height: CGFloat(half[1]))
    self.rows = rows
  }

  func write(_ w: Words, _ dt: Float, _ commands: MTLCommandBuffer) {
    func line(_ all: String...) -> String { all.filter { !$0.isEmpty }.joined(separator: " ") }
    let time = "\(w.figures.prefix(2).trimmingCharacters(in: .whitespaces)):\(w.figures.suffix(2))"
    // a narrow face has the day in a row of its own
    let three = rows["day"] != nil
    let names = three ? ["time", "day", "date"] : ["time", "date"]
    let text =
      three
      ? [time, line(w.day, w.half), line(w.date, w.month)]
      : [time, line(w.day, w.date, w.month, w.half)]
    if text != to {
      (from, k) = (to ?? text, to == nil ? 1 : 0)
      to = text
    } else if k == 1 {
      return
    } else {
      k = min(1, k + dt / Self.fade)
    }
    let width = 1024
    let height = Int((CGFloat(width) * half.height / half.width).rounded())
    guard let c = Letters.canvas(width, height) else { return }
    c.scaleBy(
      x: CGFloat(width) / half.width / 2, y: CGFloat(height) / half.height / 2)
    c.translateBy(x: half.width, y: half.height)
    c.setBlendMode(.plusLighter)
    for (words, much) in [(from, 1 - k), (text, k)] where much > 0 {
      c.setAlpha(CGFloat(much))
      for (row, word) in zip(names, words) {
        guard let place = rows[row]?.map({ CGFloat($0) }) else { continue }
        letters.stroke(
          word, in: c, x: place[0], z: place[1], height: place[2], most: half.width * 1.8)
      }
    }
    // a new texture each time: the last frame may still be reading the old one
    if let new = greyTexture(c, commands) { texture = new }
  }
}
