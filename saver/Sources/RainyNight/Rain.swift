import simd

/// Running drops and the beads they leave: the same rules as the web's rain.ts.
struct Rain {
  static let width: Float = 1.6
  static let height: Float = 0.72
  static let fade: Float = 26  // seconds until a wiped trail has misted over again

  private struct Runner {
    var x = Float.random(in: -Rain.width / 2...Rain.width / 2)
    var z = Float.random(in: Rain.height * 0.3...Rain.height)
    var r: Float = 0
    var full = Float.random(in: 0.0021...0.0034)
    var wait = Float.random(in: 4...45)
    var speed: Float = 0
    var aim: Float = 0
    var turn: Float = 0
    var since: Float = 0
    var gap: Float = 0
  }
  private struct Bead {
    var x: Float = 0
    var z: Float = -1
    var r: Float = 0
    var tall: Float = 1
    var age: Float = 1e6
    var life: Float = 1
  }

  private var runners = (0..<22).map { _ in Runner() }
  private var beads = [Bead](repeating: Bead(), count: 700)
  private var nextBead = 0
  /// Places to wipe since they were last drawn: x, z, radius, strength.
  var marks: [SIMD4<Float>] = []

  init() {
    for i in runners.indices { runners[i].wait = .random(in: 0...40) }
    // start in the middle of the shower, with trails already on the glass
    let past: Float = 60
    for s in 0..<Int(past * 20) {
      move(1 / 20, strength: exp(-(past - Float(s) / 20) / Rain.fade))
    }
  }

  mutating func move(_ dt: Float, strength: Float = 1) {
    for i in runners.indices {
      var d = runners[i]
      if d.wait > 0 {
        d.wait -= dt
        d.r = d.full * min(1, max(0, 1 - d.wait / 12)).squareRoot()
        runners[i] = d
        continue
      }
      d.since -= dt
      if d.since < 0 {
        d.since = .random(in: 0.25...1.4)
        d.aim = Float.random(in: 0...1) < 0.22 ? 0.004 : .random(in: 0.02...0.095)
      }
      d.speed += (d.aim - d.speed) * min(1, dt * 5)
      let step = d.speed * dt
      d.turn = d.turn * exp(-step * 38) + .random(in: -1...1) * step.squareRoot() * 1.5
      let parts = max(1, (step / 0.0012).rounded(.up))
      for _ in 0..<Int(parts) {
        d.x += step / parts * d.turn
        d.z -= step / parts
        marks.append(SIMD4(d.x, d.z, d.r * 1.25, strength))
      }
      d.r -= step * 0.0021
      d.gap -= step
      if d.gap < 0 {
        d.gap = .random(in: 0.004...0.022)
        beads[nextBead % beads.count] = Bead(
          x: d.x + .random(in: -0.3...0.3) * d.r, z: d.z + d.r * 1.6,
          r: d.r * .random(in: 0.18...0.5), tall: .random(in: 1...1.6), age: 0,
          life: .random(in: 18...45))
        nextBead += 1
      }
      runners[i] = d.z < -0.01 || d.r < 0.0011 ? Runner() : d
    }
    for i in beads.indices { beads[i].age += dt }
  }

  /// Every moving drop: x, z, half width, half height.
  var drops: [SIMD4<Float>] {
    beads.map { b in
      let k = b.age / b.life
      let r = b.r * max(0, 1 - k * k)
      return SIMD4(b.x, b.z, r, r * b.tall)
    } + runners.map { SIMD4($0.x, $0.z, $0.r, $0.r * (1.15 + min(0.6, $0.speed * 7))) }
  }
}
