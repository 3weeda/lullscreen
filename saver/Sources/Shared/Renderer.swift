import CoreGraphics
import Foundation
import ImageIO
import Metal
import simd

private struct Info: Decodable {
  struct Camera: Decodable { let position, target: [Float], halfWidth, halfHeight: Float }
  // a drawing has neither a place for its clock nor a cup
  struct Clock: Decodable { let position: [Float]?, yaw, faceY, midZ: Float? }
  struct Cup: Decodable { let position: [Float], tea: Float }
  struct Cover: Decodable { let wide, tall: Float }
  let camera: Camera, clock: Clock, cup: Cup?, cover: Cover
  let keep: [Float]?

  private static let spare: Float = 0.97

  /// Half the height of the view, and where its middle is: the same as the web's shared/view.ts.
  func view(_ aspect: Float) -> (tall: Float, middle: Float) {
    let (wide, high) = (camera.halfWidth, camera.halfHeight)
    if let keep {
      let tall = max(min(high, wide / aspect) * Self.spare, (keep[1] - keep[0]) / 2 / aspect)
      let room = max(0, wide * (1 + Self.spare) / 2 - tall * aspect)
      return (tall, max(-room, min(room, (keep[0] + keep[1]) / 2)))
    }
    return (
      min(max(high, wide * 0.78 / aspect), high * cover.tall * 0.985, wide * cover.wide * 0.97 / aspect), 0
    )
  }
}
private struct Layer: Decodable { let box: [Float], nx, ny: Int, depth: [Float] }

struct Mesh {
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

/// How a shader's result goes over what is there already.
enum Blend { case none, over, dim, max }
/// A pipeline: its name, its vertex and fragment functions, and how it blends.
typealias Pipe = (name: String, vertex: String, fragment: String, blend: Blend)

/// One scene: what it needs, how it moves, and in what order it is painted. The pictures, depths and
/// numbers are the website's own files.
protocol SaverScene: AnyObject {
  static var pictures: [String] { get }
  static func shaders(_ resources: URL) throws -> String
  static var pipes: [Pipe] { get }
  init(_ kit: Kit) throws
  /// Moves on by dt seconds, before the picture is painted.
  func move(_ dt: Float, _ words: Words, _ commands: MTLCommandBuffer)
  /// The scene's own numbers for its shaders, in buffer 2.
  var numbers: [Float] { get }
  func paint(_ painter: Painter)
}

/// What a scene gets to build itself from.
struct Kit {
  let device: MTLDevice
  let resources: URL
  let letters: Letters
  let pipes: [String: MTLRenderPipelineState]
  let mesh: (_ points: [Float], _ index: [UInt32]) -> Mesh

  func file(_ name: String) throws -> Data {
    try Data(contentsOf: resources.appendingPathComponent(name))
  }
  /// A flat upright sheet at depth y.
  func upright(_ x0: Float, _ x1: Float, _ y: Float, _ z0: Float, _ z1: Float) -> Mesh {
    mesh(
      [x0, y, z0, 0, 0, 1, x1, y, z0, 1, 0, 1, x1, y, z1, 1, 1, 1, x0, y, z1, 0, 1, 1],
      [0, 1, 2, 0, 2, 3])
  }
}

/// Paints one picture, layer over layer.
struct Painter {
  let encoder: MTLRenderCommandEncoder
  let pipes: [String: MTLRenderPipelineState]
  let pictures: [String: MTLTexture]
  let meshes: [String: Mesh]

  func flat(_ name: String, _ textures: [MTLTexture?] = [], on mesh: Mesh? = nil) {
    guard let m = mesh ?? meshes[name], let pipe = pipes[name] else { return }
    encoder.setRenderPipelineState(pipe)
    encoder.setVertexBuffer(m.points, offset: 0, index: 0)
    for (i, t) in textures.enumerated() { encoder.setFragmentTexture(t, index: i) }
    encoder.drawIndexedPrimitives(
      type: .triangle, indexCount: m.count, indexType: .uint32, indexBuffer: m.index,
      indexBufferOffset: 0)
  }
}

/// Copies a grey canvas into a texture with all its smaller sizes.
func greyTexture(_ c: CGContext, _ commands: MTLCommandBuffer) -> MTLTexture? {
  let d = MTLTextureDescriptor.texture2DDescriptor(
    pixelFormat: .r8Unorm, width: c.width, height: c.height, mipmapped: true)
  guard let t = commands.device.makeTexture(descriptor: d), let data = c.data,
    let blit = commands.makeBlitCommandEncoder()
  else { return nil }
  t.replace(
    region: MTLRegionMake2D(0, 0, c.width, c.height), mipmapLevel: 0, withBytes: data,
    bytesPerRow: c.bytesPerRow)
  blit.generateMipmaps(for: t)
  blit.endEncoding()
  return t
}

/// Loads a scene and draws it.
final class Renderer {
  static let format = MTLPixelFormat.bgra8Unorm

  private let queue: MTLCommandQueue
  private let info: Info
  private let eye, target: SIMD3<Float>
  private let pipes: [String: MTLRenderPipelineState]
  private var pictures: [String: MTLTexture] = [:]
  private var meshes: [String: Mesh] = [:]
  private let scene: SaverScene
  private var time: Float = 0

  init(device: MTLDevice, resources: URL) throws {
    guard let queue = device.makeCommandQueue() else { throw SceneError.missing("queue") }
    self.queue = queue
    func file(_ name: String) throws -> Data {
      try Data(contentsOf: resources.appendingPathComponent(name))
    }
    info = try JSONDecoder().decode(Info.self, from: file("scene.json"))
    let cam = info.camera
    eye = SIMD3(cam.position[0], cam.position[1], cam.position[2])
    target = SIMD3(cam.target[0], cam.target[1], cam.target[2])

    // pipelines
    let library = try device.makeLibrary(source: sharedShaders + ThisScene.shaders(resources), options: nil)
    var made: [String: MTLRenderPipelineState] = [:]
    for (name, vertex, fragment, blend) in ThisScene.pipes + [("steam", "flatVertex", "steamFragment", .over)] {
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
    pipes = made

    // pictures
    guard let commands = queue.makeCommandBuffer(), let blit = commands.makeBlitCommandEncoder()
    else { throw SceneError.missing("commands") }
    for name in ThisScene.pictures {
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
    let base = Basis(from: eye, to: target)
    let depths = try info.keep == nil ? JSONDecoder().decode([String: Layer].self, from: file("depth.json")) : [:]
    for (name, l) in depths {
      var points: [Float] = []
      var index: [UInt32] = []
      for j in 0...l.ny {
        for i in 0...l.nx {
          let (u, v) = (Float(i) / Float(l.nx), Float(j) / Float(l.ny))
          let x = (l.box[0] + (l.box[2] - l.box[0]) * u) * info.camera.halfWidth
          let y = (l.box[1] + (l.box[3] - l.box[1]) * v) * info.camera.halfHeight
          let d = l.depth[j * (l.nx + 1) + i]
          let p = eye + (base.right * x + base.up * y + base.ahead) * d
          points += [p.x, p.y, p.z, u * d, v * d, d]
          if i < l.nx && j < l.ny {
            let a = UInt32(j * (l.nx + 1) + i)
            let b = a + UInt32(l.nx) + 1
            index += [a, a + 1, b + 1, a, b + 1, b]
          }
        }
      }
      meshes[name] = mesh(points, index)
    }
    let kit = Kit(
      device: device, resources: resources,
      letters: try JSONDecoder().decode(Letters.self, from: file("letters.json")), pipes: pipes,
      mesh: mesh)
    if let cup = info.cup {
      let (x, y, z) = (cup.position[0], cup.position[1], cup.tea - 0.002)
      meshes["steam"] = kit.upright(x - 0.085, x + 0.085, y, z, z + 0.26)
    }
    scene = try ThisScene(kit)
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

  // ---------- one picture ----------
  /// Moves the scene on by dt and draws it. `drift` off keeps the camera where the pictures were made.
  func draw(
    into picture: MTLTexture, dt: Float, now: DateComponents, twelve: Bool, drift: Bool = true,
    present: MTLDrawable? = nil
  ) -> MTLCommandBuffer? {
    guard let commands = queue.makeCommandBuffer() else { return nil }
    time += dt
    scene.move(dt, Words(now, twelve: twelve), commands)

    // the camera
    var at = eye
    let aspect = Float(picture.width) / Float(picture.height)
    if drift {
      let ease = 1 - exp(-time / 15)
      at.x += sin(time * 0.071) * 0.013 * (aspect < 1 ? 0.4 : 1)
      at.z += sin(time * 0.053 + 1) * 0.005 * ease
    }
    let (tall, middle) = info.view(aspect)
    var target = target
    if info.keep != nil {
      // over a drawing the camera slides, as turning would show that it is flat
      at.x += middle
      target += SIMD3(at.x, 0, at.z)
    }
    let b = Basis(from: at, to: target)
    let (r, u, f) = (b.right / (tall * aspect), b.up / tall, b.ahead)
    let far = -dot(f, at)
    let c = info.clock
    let (place, yaw) = (c.position ?? [0, 0, 0], c.yaw ?? 0)
    let shared: [Float] = [
      r.x, u.x, f.x / 2, f.x, r.y, u.y, f.y / 2, f.y, r.z, u.z, f.z / 2, f.z,
      -dot(r, at), -dot(u, at), far / 2, far,
      at.x, at.y, at.z, time, eye.x, eye.y, eye.z, c.faceY ?? 0,
      place[0], place[1], place[2], c.midZ ?? 0, cos(yaw), sin(yaw), tall, 0,
    ]
    let own = scene.numbers

    let pass = MTLRenderPassDescriptor()
    pass.colorAttachments[0].texture = picture
    pass.colorAttachments[0].loadAction = .clear
    pass.colorAttachments[0].clearColor = MTLClearColor(red: 0.04, green: 0.03, blue: 0.024, alpha: 1)
    guard let e = commands.makeRenderCommandEncoder(descriptor: pass) else { return nil }
    e.setVertexBytes(shared, length: shared.count * 4, index: 1)
    e.setFragmentBytes(shared, length: shared.count * 4, index: 1)
    e.setFragmentBytes(own, length: own.count * 4, index: 2)
    let painter = Painter(encoder: e, pipes: pipes, pictures: pictures, meshes: meshes)
    scene.paint(painter)
    painter.flat("steam")
    e.endEncoding()
    if let present { commands.present(present) }
    commands.commit()
    return commands
  }
}
