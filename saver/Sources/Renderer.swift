import CoreGraphics
import Foundation
import ImageIO
import Metal
import simd

private struct Info: Decodable {
  struct Camera: Decodable { let position, target: [Float], halfWidth, halfHeight: Float }
  struct Clock: Decodable {
    let position, digitX, colon: [Float]
    let yaw, faceY, midZ, digitW, digitH, thick, gap: Float
  }
  struct Cup: Decodable { let position: [Float], tea: Float }
  struct Glass: Decodable { let y, z: Float }
  struct Cover: Decodable { let wide, tall: Float }
  let camera: Camera, clock: Clock, cup: Cup, glass: Glass, cover: Cover
}
private struct Layer: Decodable { let box: [Float], nx, ny: Int, depth: [Float] }

private struct Mesh {
  let points: MTLBuffer
  let index: MTLBuffer
  let count: Int
}

private struct Basis {
  let right, up, ahead: SIMD3<Float>
  init(from: SIMD3<Float>, to: SIMD3<Float>) {
    ahead = normalize(to - from)
    right = normalize(cross(ahead, SIMD3(0, 0, 1)))
    up = cross(right, ahead)
  }
}

enum SceneError: Error { case missing(String) }

/// Draws the rainy night. The pictures, depths and numbers are the website's own files.
final class Renderer {
  static let format = MTLPixelFormat.bgra8Unorm

  private let queue: MTLCommandQueue
  private let info: Info
  private let eye, target: SIMD3<Float>
  private let pipes: [String: MTLRenderPipelineState]
  private var pictures: [String: MTLTexture] = [:]
  private var meshes: [String: Mesh] = [:]
  private let wiped: MTLTexture
  private let resting: MTLBuffer
  private let restingCount: Int
  private var segments: [SIMD4<Float>] = []
  private var lit = [Float](repeating: 0, count: 28)
  private var shown: [Bool]?
  private let plate: Plate
  private var rain = Rain()
  private var time: Float = 0
  private var sinceFade: Float = 0
  private var fresh = true

  init(device: MTLDevice, resources: URL) throws {
    guard let queue = device.makeCommandQueue() else { throw SceneError.missing("queue") }
    self.queue = queue
    func file(_ name: String) throws -> Data {
      try Data(contentsOf: resources.appendingPathComponent(name))
    }
    info = try JSONDecoder().decode(Info.self, from: file("scene.json"))
    plate = try Plate(json: file("letters.json"))
    eye = SIMD3(info.camera.position[0], info.camera.position[1], info.camera.position[2])
    target = SIMD3(info.camera.target[0], info.camera.target[1], info.camera.target[2])

    // pipelines
    let library = try device.makeLibrary(source: shaderSource, options: nil)
    var made: [String: MTLRenderPipelineState] = [:]
    enum Blend { case none, over, dim, max }
    func pipe(_ name: String, _ vertex: String, _ fragment: String, _ blend: Blend) throws {
      let d = MTLRenderPipelineDescriptor()
      d.vertexFunction = library.makeFunction(name: vertex)
      d.fragmentFunction = library.makeFunction(name: fragment)
      let c = d.colorAttachments[0]!
      c.pixelFormat = blend == .dim || blend == .max ? .r16Float : Self.format
      c.isBlendingEnabled = blend != .none
      c.sourceRGBBlendFactor = blend == .dim ? .sourceAlpha : .one
      c.destinationRGBBlendFactor = blend == .max ? .one : .oneMinusSourceAlpha
      c.sourceAlphaBlendFactor = .one
      c.destinationAlphaBlendFactor = .oneMinusSourceAlpha
      if blend == .max { c.rgbBlendOperation = .max }
      made[name] = try device.makeRenderPipelineState(descriptor: d)
    }
    try pipe("pane", "flatVertex", "paneFragment", .none)
    try pipe("room", "flatVertex", "roomFragment", .over)
    try pipe("clock", "flatVertex", "clockFragment", .over)
    try pipe("cup", "flatVertex", "cupFragment", .over)
    try pipe("steam", "flatVertex", "steamFragment", .over)
    try pipe("resting", "restingVertex", "dropFragment", .over)
    try pipe("running", "runningVertex", "dropFragment", .over)
    try pipe("stamp", "stampVertex", "stampFragment", .max)
    try pipe("dim", "dimVertex", "dimFragment", .dim)
    pipes = made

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

    // pictures
    guard let commands = queue.makeCommandBuffer(), let blit = commands.makeBlitCommandEncoder()
    else { throw SceneError.missing("commands") }
    for name in ["room", "room-lit", "clock", "clock-lit", "cup", "city"] {
      let picture = try Self.load(resources.appendingPathComponent("\(name).webp"), device)
      blit.generateMipmaps(for: picture)
      pictures[name] = picture
    }
    blit.endEncoding()
    commands.commit()

    // shapes
    func mesh(_ points: [Float], _ index: [UInt32]) -> Mesh {
      Mesh(
        points: device.makeBuffer(bytes: points, length: points.count * 4)!,
        index: device.makeBuffer(bytes: index, length: index.count * 4)!, count: index.count)
    }
    func upright(_ x0: Float, _ x1: Float, _ y: Float, _ z0: Float, _ z1: Float) -> Mesh {
      mesh([x0, y, z0, 0, 0, x1, y, z0, 1, 0, x1, y, z1, 1, 1, x0, y, z1, 0, 1], [0, 1, 2, 0, 2, 3])
    }
    let base = Basis(from: eye, to: target)
    for (name, l) in try JSONDecoder().decode([String: Layer].self, from: file("depth.json")) {
      var points: [Float] = []
      var index: [UInt32] = []
      for j in 0...l.ny {
        for i in 0...l.nx {
          let (u, v) = (Float(i) / Float(l.nx), Float(j) / Float(l.ny))
          let x = (l.box[0] + (l.box[2] - l.box[0]) * u) * info.camera.halfWidth
          let y = (l.box[1] + (l.box[3] - l.box[1]) * v) * info.camera.halfHeight
          let p = eye + (base.right * x + base.up * y + base.ahead) * l.depth[j * (l.nx + 1) + i]
          points += [p.x, p.y, p.z, u, v]
          if i < l.nx && j < l.ny {
            let a = UInt32(j * (l.nx + 1) + i)
            let b = a + UInt32(l.nx) + 1
            index += [a, a + 1, b + 1, a, b + 1, b]
          }
        }
      }
      meshes[name] = mesh(points, index)
    }
    meshes["pane"] = upright(
      -Rain.width / 2, Rain.width / 2, info.glass.y, info.glass.z, info.glass.z + Rain.height)
    let (x, y, z) = (info.cup.position[0], info.cup.position[1], info.cup.tea - 0.002)
    meshes["steam"] = upright(x - 0.085, x + 0.085, y, z, z + 0.26)
  }

  private static func load(_ url: URL, _ device: MTLDevice) throws -> MTLTexture {
    guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
      let image = CGImageSourceCreateImageAtIndex(source, 0, nil)
    else { throw SceneError.missing(url.lastPathComponent) }
    let (w, h) = (image.width, image.height)
    // its own colour space in and out, so that the numbers stay as they are in the file
    guard
      let context = CGContext(
        data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
        space: image.colorSpace ?? CGColorSpace(name: CGColorSpace.sRGB)!,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
    else { throw SceneError.missing(url.lastPathComponent) }
    context.setBlendMode(.copy)
    context.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
    let d = MTLTextureDescriptor.texture2DDescriptor(
      pixelFormat: .rgba8Unorm, width: w, height: h, mipmapped: true)
    d.usage = [.shaderRead, .renderTarget]
    guard let texture = device.makeTexture(descriptor: d) else {
      throw SceneError.missing(url.lastPathComponent)
    }
    texture.replace(
      region: MTLRegionMake2D(0, 0, w, h), mipmapLevel: 0, withBytes: context.data!, bytesPerRow: w * 4)
    return texture
  }

  // ---------- the time ----------
  private static let figures = [
    "1111110", "0110000", "1101101", "1111001", "0110011", "1011011", "1011111", "1110000",
    "1111111", "1111011",
  ].map { $0.map { $0 == "1" } }

  private func showTime(_ hour: Int, _ minute: Int, twelve: Bool, _ dt: Float) {
    let h = twelve ? (hour % 12 == 0 ? 12 : hour % 12) : hour
    let digits: [Int?] = [h < 10 && twelve ? nil : h / 10, h % 10, minute / 10, minute % 10]
    let want = digits.flatMap { $0.map { Self.figures[$0] } ?? [Bool](repeating: false, count: 7) }
    if shown == nil { lit = want.map { $0 ? 1 : 0 } }
    shown = want
    let k = 1 - exp(-dt / 0.12)
    for i in 0..<28 { lit[i] += ((want[i] ? 1 : 0) - lit[i]) * k }
  }

  // ---------- one picture ----------
  /// Moves the scene on by dt and draws it. `drift` off keeps the camera where the pictures were made.
  func draw(
    into picture: MTLTexture, dt: Float, now: DateComponents, twelve: Bool, drift: Bool = true,
    present: MTLDrawable? = nil
  ) -> MTLCommandBuffer? {
    guard let commands = queue.makeCommandBuffer() else { return nil }
    time += dt
    showTime(now.hour ?? 0, now.minute ?? 0, twelve: twelve, dt)
    plate.write(now, twelve: twelve, commands)
    rain.move(dt)
    wipe(commands, dt)

    // the camera
    var at = eye
    let aspect = Float(picture.width) / Float(picture.height)
    if drift {
      let ease = 1 - exp(-time / 15)
      at.x += sin(time * 0.071) * 0.013 * (aspect < 1 ? 0.4 : 1)
      at.z += sin(time * 0.053 + 1) * 0.005 * ease
    }
    let (cam, cover) = (info.camera, info.cover)
    let tall = min(
      max(cam.halfHeight, cam.halfWidth * 0.78 / aspect), cam.halfHeight * cover.tall * 0.985,
      cam.halfWidth * cover.wide * 0.97 / aspect)
    let b = Basis(from: at, to: target)
    let (r, u, f) = (b.right / (tall * aspect), b.up / tall, b.ahead)
    let far = -dot(f, at)
    var s: [Float] = [
      r.x, u.x, f.x / 2, f.x, r.y, u.y, f.y / 2, f.y, r.z, u.z, f.z / 2, f.z,
      -dot(r, at), -dot(u, at), far / 2, far,
      at.x, at.y, at.z, time, eye.x, eye.y, eye.z, info.clock.faceY,
    ]
    s += info.clock.position + [info.clock.midZ, cos(info.clock.yaw), sin(info.clock.yaw)] + info.clock.colon
    for g in segments { s += [g.x, g.y, g.z, g.w] }
    s += lit

    let pass = MTLRenderPassDescriptor()
    pass.colorAttachments[0].texture = picture
    pass.colorAttachments[0].loadAction = .clear
    pass.colorAttachments[0].clearColor = MTLClearColor(red: 0.04, green: 0.03, blue: 0.024, alpha: 1)
    guard let e = commands.makeRenderCommandEncoder(descriptor: pass) else { return nil }
    e.setVertexBytes(s, length: s.count * 4, index: 1)
    e.setFragmentBytes(s, length: s.count * 4, index: 1)
    func flat(_ name: String, _ textures: [MTLTexture?]) {
      let m = meshes[name]!
      e.setRenderPipelineState(pipes[name]!)
      e.setVertexBuffer(m.points, offset: 0, index: 0)
      for (i, t) in textures.enumerated() { e.setFragmentTexture(t, index: i) }
      e.drawIndexedPrimitives(
        type: .triangle, indexCount: m.count, indexType: .uint32, indexBuffer: m.index,
        indexBufferOffset: 0)
    }
    func quads(_ name: String, _ buffer: MTLBuffer, _ count: Int) {
      e.setRenderPipelineState(pipes[name]!)
      e.setVertexBuffer(buffer, offset: 0, index: 0)
      e.setVertexTexture(wiped, index: 0)
      e.setFragmentTexture(pictures["city"], index: 0)
      e.drawPrimitives(type: .triangleStrip, vertexStart: 0, vertexCount: 4, instanceCount: count)
    }
    flat("pane", [pictures["city"], wiped])
    quads("resting", resting, restingCount)
    let drops = rain.drops
    if let moving = queue.device.makeBuffer(bytes: drops, length: drops.count * 16) {
      quads("running", moving, drops.count)
    }
    flat("room", [pictures["room"], pictures["room-lit"]])
    flat("clock", [pictures["clock"], pictures["clock-lit"], plate.texture])
    flat("cup", [pictures["cup"]])
    flat("steam", [])
    e.endEncoding()
    if let present { commands.present(present) }
    commands.commit()
    return commands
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
      let marks = queue.device.makeBuffer(bytes: rain.marks, length: rain.marks.count * 16)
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
