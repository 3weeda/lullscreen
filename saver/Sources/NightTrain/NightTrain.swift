import Foundation
import Metal

private struct Info: Decodable {
  struct Clock: Decodable { let cards: [[Float]] }
  struct Window: Decodable { let y, x, z0, z1: Float }
  let clock: Clock, window: Window
}

/// The scene that this saver shows.
typealias ThisScene = NightTrain

final class NightTrain: SaverScene {
  static func shaders(_ resources: URL) -> String { nightTrainShaders }
  static let pictures = [
    "room", "lamp", "clock", "cup", "room-lit", "clock-lit",
    "room-passing", "lamp-passing", "clock-passing", "cup-passing",
  ]
  static let pipes: [Pipe] = [
    ("outside", "flatVertex", "outsideFragment", .none),
    ("room", "flatVertex", "roomFragment", .over),
    ("lamp", "flatVertex", "thingFragment", .over),
    ("clock", "flatVertex", "clockFragment", .over),
    ("cup", "flatVertex", "thingFragment", .over),
  ]

  private let info: Info
  private let board: Board
  private let outside: Mesh
  private var ridden = 0.0

  init(_ kit: Kit) throws {
    info = try JSONDecoder().decode(Info.self, from: kit.file("scene.json"))
    board = Board(letters: kit.letters, cards: info.clock.cards)
    let w = info.window
    outside = kit.upright(-w.x - 0.025, w.x + 0.025, w.y, w.z0 - 0.025, w.z1 + 0.025)
  }

  func move(_ dt: Float, _ words: Words, _ commands: MTLCommandBuffer) {
    ridden += Double(dt)
    board.move(dt, words, commands)
  }

  var numbers: [Float] {
    let way = Ride.way(ridden)
    let light = Ride.light(way) * 0.85
    let w = info.window
    var n: [Float] = [Float(light.x), Float(light.y), Float(light.z), Float(Ride.lamp(way))]
    n += [w.y, w.x, w.z0, w.z1]
    n += Ride.passed(way).joined()
    for c in board.cards { n += c }
    for s in board.state { n += [s.x, s.y, s.z, 0] }
    return n
  }

  func paint(_ p: Painter) {
    p.flat("outside", on: outside)
    p.flat("room", [p.pictures["room"], p.pictures["room-passing"], p.pictures["room-lit"], board.texture])
    p.flat("lamp", [p.pictures["lamp"], p.pictures["lamp-passing"]])
    p.flat("clock", [p.pictures["clock"], p.pictures["clock-passing"], p.pictures["clock-lit"], board.texture])
    p.flat("cup", [p.pictures["cup"], p.pictures["cup-passing"]])
  }
}
