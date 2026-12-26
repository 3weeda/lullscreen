// Loads the built saver the way the system does, without taking over the screen: host <path to .saver>
import AppKit
import ScreenSaver

func memory() -> Double {
  var i = task_vm_info_data_t()
  var n = mach_msg_type_number_t(MemoryLayout<task_vm_info_data_t>.size / 4)
  _ = withUnsafeMutablePointer(to: &i) { $0.withMemoryRebound(to: integer_t.self, capacity: Int(n)) { task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), $0, &n) } }
  return Double(i.phys_footprint) / 1e6
}
func cpu() -> Double {
  var r = rusage(); getrusage(RUSAGE_SELF, &r)
  return Double(r.ru_utime.tv_sec + r.ru_stime.tv_sec) + Double(r.ru_utime.tv_usec + r.ru_stime.tv_usec) / 1e6
}
func run(_ s: Double) { RunLoop.main.run(until: Date(timeIntervalSinceNow: s)) }

@main struct Host {
  static func main() {
    setbuf(stdout, nil)
    let app = NSApplication.shared
    app.setActivationPolicy(.prohibited)
    let bundle = Bundle(path: CommandLine.arguments[1])!
    guard bundle.load(), let type = bundle.principalClass as? ScreenSaverView.Type else { print("FAILED to load"); exit(1) }
    print("class", type, "arch", bundle.executableArchitectures ?? [])
    // nearly invisible and behind everything, in a corner
    let window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 960, height: 540), styleMask: .borderless, backing: .buffered, defer: false)
    window.alphaValue = 0.01; window.ignoresMouseEvents = true; window.level = .init(-1)
    window.orderBack(nil)
    for preview in [false, true] {
      autoreleasepool {
        let v = type.init(frame: window.contentView!.bounds, isPreview: preview)!
        window.contentView = v
        v.startAnimation(); run(1)
        let layer = v.layer as! CAMetalLayer
        let c = cpu(); run(4)
        print("preview", preview, "animating", v.isAnimating, "drawable", layer.drawableSize, String(format: "cpu %.1f%% memory %.0f MB", (cpu() - c) / 4 * 100, memory()))
        if !preview {
          v.perform(NSSelectorFromString("leave")); run(0.5)
          let c = cpu(); run(2)
          print(String(format: "after leaving: animating %@ cpu %.1f%% memory %.0f MB", String(v.isAnimating), (cpu() - c) / 2 * 100, memory()))
          v.startAnimation(); run(0.5); print("comes back:", v.isAnimating)
        }
        v.stopAnimation()
        window.contentView = NSView()
      }
    }
    // memory must settle, not climb, when the saver starts and leaves again and again
    for round in 1...40 {
      autoreleasepool {
        let v = type.init(frame: window.contentView!.bounds, isPreview: false)!
        window.contentView = v; v.startAnimation(); run(0.3); v.perform(NSSelectorFromString("leave")); window.contentView = NSView()
      }
      if round % 10 == 0 { run(1); print(String(format: "after %d rounds: memory %.0f MB", round, memory())) }
    }
    run(5); print(String(format: "5 s later: memory %.0f MB", memory()))
  }
}
