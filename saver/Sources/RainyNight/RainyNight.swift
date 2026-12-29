import Foundation
import Metal
import simd

private struct Info: Decodable {
  struct Clock: Decodable {
    let digitX, colon: [Float]
    let digitW, digitH, thick, gap: Float
    let rows: [String: [Float]]
  }
  struct Glass: Decodable { let y, z: Float }
  let clock: Clock, glass: Glass
}

/// The scene that this saver shows.
typealias ThisScene = RainyNight

final class RainyNight: SaverScene {
  static func shaders(_ resources: URL) -> String { rainyNightShaders }
  static let pictures = ["room", "room-lit", "clock", "clock-lit", "cup", "city"]
  static let pipes: [Pipe] = [
    ("pane", "flatVertex", "paneFragment", .none),
    ("room", "flatVertex", "roomFragment", .over),
    ("clock", "flatVertex", "clockFragment", .over),
    ("cup", "flatVertex", "cupFragment", .over),
    ("resting", "restingVertex", "dropFragment", .over),
    ("running", "runningVertex", "dropFragment", .over),
    ("stamp", "stampVertex", "stampFragment", .max),
    ("dim", "dimVertex", "dimFragment", .dim),
  ]

  private let pipes: [String: MTLRenderPipelineState]
  private let info: Info
  private let pane: Mesh
  private let wiped: MTLTexture
  private let resting: MTLBuffer
  private let restingCount: Int
  private var segments: [SIMD4<Float>] = []
  private var lit = [Float](repeating: 0, count: 28)
  private var shown: [Bool]?
  private let plate: Plate
  private var rain = Rain()
  private var sinceFade: Float = 0
  private var fresh = true

  init(_ kit: Kit) throws {
    let device = kit.device
    pipes = kit.pipes
    info = try JSONDecoder().decode(Info.self, from: kit.file("scene.json"))
    plate = Plate(letters: kit.letters, rows: info.clock.rows)
    pane = kit.upright(
      -Rain.width / 2, Rain.width / 2, info.glass.y, info.glass.z, info.glass.z + Rain.height)

    // where the mist is wiped away
    let w = MTLTextureDescriptor.texture2DDescriptor(
      pixelFormat: .r16Float, width: 1024, height: 460, mipmapped: false)
    w.usage = [.renderTarget, .shaderRead]
    w.storageMode = .private
    guard let wiped = device.makeTexture(descriptor: w) else { throw SceneError.missing("texture") }
    self.wiped = wiped

    // resting drops: each lives a minute or more, then forms again elsewhere
    var rest: [SIMD4<Float>] = []
    for (count, lo, hi) in [(1000, 0.0015, 0.0033), (6500, 0.0008, 0.0016), (13000, 0.0004, 0.0008)] as [(Int, Float, Float)] {
      for _ in 0..<count {
        let k = Float.random(in: 0...1)
        rest.append(SIMD4(.random(in: 0...1), .random(in: 0...1), .random(in: 0...1), .random(in: 70...220)))
        rest.append(SIMD4(lo + (hi - lo) * k * k, 0, 0, 0))
      }
    }
    restingCount = rest.count / 2
    resting = device.makeBuffer(bytes: rest, length: rest.count * 16)!

    // the clock's segments, a to g of each figure
    let c = info.clock
    let (r, t, g) = (c.digitW / 2 - c.thick / 2, c.digitH / 2 - c.thick / 2, c.gap)
    let shape: [SIMD4<Float>] = [
      SIMD4(-r + g, t, r - g, t), SIMD4(r, t - g, r, g), SIMD4(r, -g, r, -t + g),
      SIMD4(-r + g, -t, r - g, -t), SIMD4(-r, -g, -r, -t + g), SIMD4(-r, t - g, -r, g),
      SIMD4(-r + g, 0, r - g, 0),
    ]
    segments = c.digitX.flatMap { x in shape.map { $0 + SIMD4(x, 0, x, 0) } }
  }

  var numbers: [Float] {
    info.clock.colon + [0, 0] + segments.flatMap { [$0.x, $0.y, $0.z, $0.w] } + lit
  }

  func move(_ dt: Float, _ words: Words, _ commands: MTLCommandBuffer) {
    showTime(words.figures, dt)
    plate.write(words, commands)
    rain.move(dt)
    wipe(commands, dt)
  }

  func paint(_ p: Painter) {
    func quads(_ name: String, _ buffer: MTLBuffer, _ count: Int) {
      p.encoder.setRenderPipelineState(pipes[name]!)
      p.encoder.setVertexBuffer(buffer, offset: 0, index: 0)
      p.encoder.setVertexTexture(wiped, index: 0)
      p.encoder.setFragmentTexture(p.pictures["city"], index: 0)
      p.encoder.drawPrimitives(
        type: .triangleStrip, vertexStart: 0, vertexCount: 4, instanceCount: count)
    }
    p.flat("pane", [p.pictures["city"], wiped], on: pane)
    quads("resting", resting, restingCount)
    let drops = rain.drops
    if let moving = p.encoder.device.makeBuffer(bytes: drops, length: drops.count * 16) {
      quads("running", moving, drops.count)
    }
    p.flat("room", [p.pictures["room"], p.pictures["room-lit"]])
    p.flat("clock", [p.pictures["clock"], p.pictures["clock-lit"], plate.texture])
    p.flat("cup", [p.pictures["cup"]])
  }

  // ---------- the time ----------
  private static let figures = [
    "1111110", "0110000", "1101101", "1111001", "0110011", "1011011", "1011111", "1110000",
    "1111111", "1111011",
  ].map { $0.map { $0 == "1" } }

  private func showTime(_ figures: String, _ dt: Float) {
    let want = figures.flatMap {
      $0.wholeNumberValue.map { Self.figures[$0] } ?? [Bool](repeating: false, count: 7)
    }
    if shown == nil { lit = want.map { $0 ? 1 : 0 } }
    shown = want
    let k = 1 - exp(-dt / 0.12)
    for i in 0..<28 { lit[i] += ((want[i] ? 1 : 0) - lit[i]) * k }
  }

  private func wipe(_ commands: MTLCommandBuffer, _ dt: Float) {
    let pass = MTLRenderPassDescriptor()
    pass.colorAttachments[0].texture = wiped
    pass.colorAttachments[0].loadAction = fresh ? .clear : .load
    pass.colorAttachments[0].clearColor = MTLClearColor(red: 0, green: 0, blue: 0, alpha: 0)
    guard let e = commands.makeRenderCommandEncoder(descriptor: pass) else { return }
    fresh = false
    sinceFade += dt
    if sinceFade > 0.25 {
      var by = 1 - exp(-sinceFade / Rain.fade)
      sinceFade = 0
      e.setRenderPipelineState(pipes["dim"]!)
      e.setFragmentBytes(&by, length: 4, index: 0)
      e.drawPrimitives(type: .triangleStrip, vertexStart: 0, vertexCount: 4)
    }
    if !rain.marks.isEmpty,
      let marks = commands.device.makeBuffer(bytes: rain.marks, length: rain.marks.count * 16)
    {
      e.setRenderPipelineState(pipes["stamp"]!)
      e.setVertexBuffer(marks, offset: 0, index: 0)
      e.drawPrimitives(
        type: .triangleStrip, vertexStart: 0, vertexCount: 4, instanceCount: rain.marks.count)
    }
    rain.marks.removeAll(keepingCapacity: true)
    e.endEncoding()
  }
}
