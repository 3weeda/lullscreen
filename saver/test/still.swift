// Draws one picture of the scene without a screen: still <resources> <out.png> <w> <h> <seconds> [HH MM]
import AppKit
import Metal

@main struct Still {
  static func main() throws {
    let a = CommandLine.arguments
    let device = MTLCreateSystemDefaultDevice()!
    let r = try Renderer(device: device, resources: URL(fileURLWithPath: a[1]))
    let (w, h) = (Int(a[3])!, Int(a[4])!)
    let d = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: Renderer.format, width: w, height: h, mipmapped: false)
    d.usage = [.renderTarget]
    d.storageMode = .shared
    let t = device.makeTexture(descriptor: d)!
    let (hour, minute) = a.count > 6 ? (Int(a[6])!, Int(a[7])!) : (23, 47)
    let now = DateComponents(year: 2026, month: 12, day: 26, hour: hour, minute: minute, weekday: 7)
    let frames = max(1, Int(Double(a[5])! * 60))
    var gpu = 0.0
    let start = Date()
    for _ in 0..<frames {
      autoreleasepool {
        let c = r.draw(into: t, dt: frames == 1 ? 0 : 1 / 60, now: now, twelve: true, drift: frames > 1)!
        c.waitUntilCompleted()
        if let e = c.error { print("GPU error", e) }
        gpu += c.gpuEndTime - c.gpuStartTime
      }
    }
    print(String(format: "%d frames, GPU %.2f ms, all %.2f ms each", frames, gpu / Double(frames) * 1000, Date().timeIntervalSince(start) / Double(frames) * 1000))
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: w * 4, bitsPerPixel: 32)!
    t.getBytes(rep.bitmapData!, bytesPerRow: w * 4, from: MTLRegionMake2D(0, 0, w, h), mipmapLevel: 0)
    let p = rep.bitmapData!
    for i in stride(from: 0, to: w * h * 4, by: 4) { swap(&p[i], &p[i + 2]); p[i + 3] = 255 }
    try rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: a[2]))
  }
}
