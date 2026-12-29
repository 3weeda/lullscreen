import Foundation

/// How the train moves, in metres, and the lamps by the track: the same as the web's ride.ts.
enum Ride {
  static let speed = 10.0  // metres a second
  private static let far = 40.0  // from the train to the lamps
  private static let (gap, group, every) = (56.0, 5, 20)

  /// The way until this moment. It starts a little before the first stop.
  static func way(_ seconds: Double) -> Double { seconds * speed + 950 }

  private static func isLamp(_ k: Int) -> Bool { ((k % every) + every) % every < group }

  /// Cell and distance of each layer outside.
  private static let layers = [
    (0.3, 2600.0), (0.14, 850.0), (0.012, 900.0), (0.022, 330.0), (0.06, 190.0), (0.075, 130.0),
    (0.05, 85.0),
  ]
  /// The cells passed in each layer: whole ones and the rest, so that hours of travel stay exact.
  static func passed(_ way: Double) -> [[Float]] {
    layers.map { cell, far in
      let at = way / (cell * far)
      return [Float(at.rounded(.down)), Float(at - at.rounded(.down)), 0, 0]
    }
  }

  /// Where the lamp in view stands, as metres to the side for each metre ahead; 9 when none is.
  /// `next` asks for its neighbours.
  static func lamp(_ way: Double, next: Int = 0) -> Double {
    let k = Int((way / gap).rounded()) + next
    return isLamp(k) ? (Double(k) * gap - way) / far : 9
  }

  /// How much light the lamps throw into the car from the left, the middle and the right.
  static func light(_ way: Double) -> SIMD3<Double> {
    var sum = SIMD3<Double>()
    let near = Int((way / gap).rounded())
    for k in (near - 1)...(near + 1) where isLamp(k) {
      let x = (Double(k) * gap - way) / far
      let s = min(1, max(-1, x / 0.6))
      let t = min(1, max(0, (abs(x) - 0.45) / 0.6))
      sum += SIMD3(max(0, -s), 1 - abs(s), max(0, s)) * (1 - t * t * (3 - 2 * t))
    }
    return sum
  }
}
