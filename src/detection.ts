import { PitchDetector } from 'pitchy'
import { midi, pc } from './music'

export function tracker(length: number, sampleRate: number, floor = -54) {
  const detector = PitchDetector.forFloat32Array(length)
  detector.minVolumeDecibels = floor
  detector.clarityThreshold = 0.94
  let recent: number[] = []
  return (samples: Float32Array) => {
    const [f, clarity] = detector.findPitch(samples, sampleRate)
    if (!Number.isFinite(f) || f < 17 || f > 5200 || clarity < 0.87) {
      recent = []
      return null
    }
    if (Math.abs(Math.log2(f / recent.at(-1)!)) > 0.006) recent = []
    recent.push(f)
    if (recent.length > 3) recent.shift()
    return recent.slice().sort((a, b) => a - b)[Math.floor(recent.length / 2)]
  }
}
// Weight local spectral maxima. Chord practice checks pitch classes, not fingering.
export function chroma(bins: Float32Array, binHz: number, a4 = 440) {
  const power = new Float32Array(12)
  for (let i = Math.max(1, Math.floor(60 / binHz)); i < Math.min(bins.length - 1, 1000 / binHz); i++) {
    const y = bins[i],
      l = bins[i - 1],
      r = bins[i + 1]
    if (y < -64 || l >= y || r > y) continue
    const x = midi((i + (0.5 * (l - r)) / (l + r - 2 * y)) * binHz, a4)
    if (!Number.isFinite(x) || Math.abs(x - Math.round(x)) > 0.38) continue
    power[pc(Math.round(x))] += 10 ** (y / 20)
  }
  return Array.from(power)
}
export function chordScore(power: number[], pitches: number[]) {
  const classes = [...new Set(pitches.map(pc))]
  const total = power.reduce((a, b) => a + b, 0)
  const peak = Math.max(...power)
  if (!(peak > 0) || !classes.length || classes.some((k) => power[k] < peak * 0.095)) return 0
  return classes.reduce((sum, k) => sum + power[k], 0) / total
}
