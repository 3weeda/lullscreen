import CoreGraphics
import Metal

/// The cards of the departure board, those that hang there and those that fall: the web's cards.ts.
final class Board {
  static let (across, down) = (8, 5)
  private static let (w, h) = (256, 320)
  private static let (tall, wide): (CGFloat, CGFloat) = (0.7, 0.8)  // how much of a card a letter takes
  private static let fall: Float = 0.46  // seconds

  let cards: [[Float]]
  /// For each card: the old character, the new one, and how far it has fallen, 0 to 1.
  private(set) var state: [SIMD3<Float>]
  private(set) var texture: MTLTexture?
  private let letters: Letters
  private let characters: [Character]
  private var shown: [Character]?

  init(letters: Letters, cards: [[Float]]) {
    (self.letters, self.cards) = (letters, cards)
    characters = [" "] + Array(letters.all)
    precondition(characters.count <= Self.across * Self.down)
    state = cards.map { _ in SIMD3(0, 0, 1) }
  }

  func move(_ dt: Float, _ words: Words, _ commands: MTLCommandBuffer) {
    if texture == nil { texture = draw().flatMap { greyTexture($0, commands) } }
    func pad(_ s: String, left: Bool) -> String {
      s.count > 1 ? s : left ? " " + s : s + String(repeating: " ", count: 2 - s.count)
    }
    let text = Array(
      words.figures + words.day + pad(words.date, left: true) + words.month
        + pad(words.half, left: false))
    if text != shown {
      for i in state.indices {
        let to = Float(characters.firstIndex(of: text[i]) ?? 0)
        // the cards do not all let go at the same moment
        if to != state[i].y { state[i] = SIMD3(state[i].y, to, shown == nil ? 1 : .random(in: -0.5...0)) }
      }
      shown = text
    }
    for i in state.indices where state[i].z < 1 { state[i].z = min(1, state[i].z + dt / Self.fall) }
  }

  private func draw() -> CGContext? {
    guard let c = Letters.canvas(Self.w * Self.across, Self.h * Self.down) else { return nil }
    let (w, h) = (CGFloat(Self.w), CGFloat(Self.h))
    let shape = CGFloat(cards[0][2] / cards[0][3])
    for (i, character) in characters.enumerated() {
      c.saveGState()
      c.translateBy(
        x: (CGFloat(i % Self.across) + 0.5) * w,
        y: h * CGFloat(Self.down) - (CGFloat(i / Self.across) + 0.5) * h)
      // the web strokes with an even width in dots, and so does this
      c.scaleBy(x: h, y: h)
      letters.stroke(
        String(character), in: c, x: 0, z: 0, height: Self.tall, most: shape * Self.wide,
        stretch: w / h / shape)
      c.restoreGState()
    }
    return c
  }
}
