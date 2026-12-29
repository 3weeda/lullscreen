import Metal
import QuartzCore
import ScreenSaver
import os

/// What every saver does around its scene. Each saver has its own small subclass, as the system
/// may load several savers into one process and tells them apart by the name of this class.
class SaverView: ScreenSaverView {
  private static let log = Logger(
    subsystem: Bundle(for: SaverView.self).bundleIdentifier ?? "lullscreen", category: "saver")
  private static let mostPixels: CGFloat = 3840 * 2160

  private let device = MTLCreateSystemDefaultDevice()
  private var renderer: Renderer?
  private var last: CFTimeInterval = 0

  override init?(frame: NSRect, isPreview: Bool) {
    super.init(frame: frame, isPreview: isPreview)
    setUp()
  }

  required init?(coder: NSCoder) {
    super.init(coder: coder)
    setUp()
  }

  private func setUp() {
    animationTimeInterval = 1 / 60
    wantsLayer = true
    // Recent versions of macOS may keep a saver alive after it has left the screen, without ever
    // calling stopAnimation. This notice does arrive, so all work and memory is let go here.
    if !isPreview {
      DistributedNotificationCenter.default().addObserver(
        self, selector: #selector(leave), name: .init("com.apple.screensaver.willstop"), object: nil)
    }
  }

  deinit { DistributedNotificationCenter.default().removeObserver(self) }

  override func makeBackingLayer() -> CALayer {
    let layer = CAMetalLayer()
    layer.device = device
    layer.pixelFormat = Renderer.format
    layer.colorspace = CGColorSpace(name: CGColorSpace.sRGB)
    layer.isOpaque = true
    layer.backgroundColor = CGColor(red: 0.04, green: 0.08, blue: 0.13, alpha: 1)
    return layer
  }

  override func startAnimation() {
    super.startAnimation()
    guard renderer == nil, let device,
      let resources = Bundle(for: SaverView.self).resourceURL
    else { return }
    do {
      renderer = try Renderer(device: device, resources: resources)
      last = 0
    } catch {
      Self.log.error("could not start: \(String(describing: error), privacy: .public)")
    }
  }

  override func stopAnimation() {
    super.stopAnimation()
    renderer = nil
  }

  @objc private func leave() {
    if isAnimating { stopAnimation() } else { renderer = nil }
  }

  override func animateOneFrame() {
    guard let renderer, let window, let layer = layer as? CAMetalLayer else { return }
    let scale = window.backingScaleFactor
    var size = CGSize(width: bounds.width * scale, height: bounds.height * scale)
    guard size.width >= 1, size.height >= 1 else { return }
    let less = min(1, (Self.mostPixels / (size.width * size.height)).squareRoot())
    size = CGSize(width: (size.width * less).rounded(), height: (size.height * less).rounded())
    if layer.drawableSize != size { layer.drawableSize = size }

    autoreleasepool {
      guard let drawable = layer.nextDrawable() else { return }
      let now = CACurrentMediaTime()
      let dt = last == 0 ? 0 : min(now - last, 0.1)
      last = now
      let t = Calendar.current.dateComponents([.year, .month, .day, .weekday, .hour, .minute], from: Date())
      _ = renderer.draw(
        into: drawable.texture, dt: Float(dt), now: t, twelve: Self.twelve, present: drawable)
    }
  }

  /// 12 or 24 hours, as set in System Settings.
  private static let twelve =
    DateFormatter.dateFormat(fromTemplate: "j", options: 0, locale: .autoupdatingCurrent)?
    .contains("a") ?? false

  override var hasConfigureSheet: Bool { false }
  override var configureSheet: NSWindow? { nil }
}
