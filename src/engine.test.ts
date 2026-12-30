import { test, expect, describe } from 'vitest'
import { hz, midi, nearestString, notes, label, parseNote } from './music'
import { catalog, guitar, instruments, matches } from './catalog'
import { chroma, tracker, chordScore } from './detection'
import { books, display, findChord } from './shapes'
import { parseChart } from './chart'

describe('Интервалы и строи', () => {
  test('обратимость калибровки', () => {
    for (const a of [400, 432, 440, 480])
      for (let n = 17; n <= 109; n++) expect(midi(hz(n, a), a)).toBeCloseTo(n, 8)
    expect(hz(40)).toBeCloseTo(82.407, 3)
    expect(parseNote('C#4')).toBe(parseNote('Db4'))
    expect(label(69, 'ru')).toBe('Ля4')
  })
  test('порядок и одинаковые струны', () => {
    const s = notes('G4 C4 E4 A4')
    expect(nearestString(66.6, s)).toBe(0)
    expect(nearestString(59.7, s)).toBe(1)
    expect(nearestString(64, [64, 64, 69], 1)).toBe(1)
  })
  test('все встроенные строи имеют уникальные идентификаторы и допустимые ноты', () => {
    const six = catalog.filter((t) => t.instrument === guitar)
    console.log({
      presets: catalog.length,
      instruments: instruments.length,
      six: six.length,
      distinctSix: new Set(six.map((t) => t.strings.join())).size,
    })
    expect(new Set(catalog.map((t) => t.id)).size).toBe(catalog.length)
    expect(six.length).toBeGreaterThanOrEqual(100)
    expect(new Set(six.map((t) => t.strings.join())).size).toBe(six.length)
    for (const t of catalog) {
      expect(t.strings.length).toBeGreaterThan(0)
      expect(t.strings.every((v) => Number.isInteger(v) && v >= 17 && v <= 109)).toBe(true)
    }
    expect(six.find((t) => t.name === 'Drop C')?.strings).toEqual(notes('C2 G2 C3 F3 A3 D4'))
    expect(six.find((t) => matches(t, 'dadgad', 'sharp'))?.strings).toEqual(notes('D2 A2 D3 G3 A3 D4'))
    expect(six.find((t) => matches(t, 'D Modal', 'flat'))?.strings).toEqual(notes('D2 A2 D3 G3 A3 D4'))
    expect(six.find((t) => matches(t, 'Drop C Sharp', 'flat'))?.strings).toEqual(
      notes('C#2 G#2 C#3 F#3 A#3 D#4'),
    )
  })
})
describe('Распознавание высоты', () => {
  for (const rate of [44100, 48000, 96000])
    test('затухающая струна при ' + rate + ' Гц', () => {
      const size = rate > 65000 ? 16384 : 8192
      const detect = tracker(size, rate)
      let worst = 0
      for (const n of [20, 23, 28, 35, 38, 40, 45, 50, 55, 59, 64, 69, 76, 84, 96]) {
        for (const cents of [-32, 0, 17]) {
          const f = hz(n + cents / 100, 432)
          const signal = Float32Array.from({ length: size }, (_, i) => {
            const t = i / rate,
              phase = 2 * Math.PI * t * f
            return (
              0.2 *
              Math.exp(-t * 3) *
              (Math.sin(phase) + 0.65 * Math.sin(2 * phase + 0.8) + 0.3 * Math.sin(3 * phase + 0.3))
            )
          })
          const measured = detect(signal)
          expect(measured).toBeTruthy()
          worst = Math.max(worst, Math.abs(1200 * Math.log2(measured! / f)))
        }
      }
      console.log(rate, 'max cents', worst)
      expect(worst).toBeLessThan(1)
    })
  test('тишина и шум не считаются нотой', () => {
    const detect = tracker(8192, 48000)
    expect(detect(new Float32Array(8192))).toBeNull()
    let seed = 47
    expect(
      detect(
        Float32Array.from({ length: 8192 }, () => {
          seed = (seed * 48271) % 2147483647
          return seed / 2147483647 - 0.5
        }),
      ),
    ).toBeNull()
  })
  test('различает мажор, минор и одну ноту', () => {
    const bins = new Float32Array(4096).fill(-110)
    const step = 48000 / 8192
    for (const n of [48, 52, 55, 60, 64]) bins[Math.round(hz(n) / step)] = -25
    const energy = chroma(bins, step)
    expect(chordScore(energy, [48, 52, 55])).toBeGreaterThan(0.8)
    expect(chordScore(energy, [48, 51, 55])).toBe(0)
    expect(chordScore([], [48, 52, 55])).toBe(0)
  })
})
test('аккорды, каподастр и табулатуры', () => {
  for (const book of Object.keys(books))
    for (const symbol of ['C', 'D', 'Em', 'Am', 'B', 'G', 'F', 'F#m', 'D7', 'Asus4', 'Cmaj7']) {
      expect(findChord(symbol, 0, book)?.positions[0].midi.length).toBeGreaterThan(1)
    }
  expect(display(findChord('Am7', 2)!)).toBe('Bm7')
  expect(display(findChord('G', -2)!)).toBe('F')
  expect(display(findChord('G7', 0, 'Гитара', true)!)).toBe('G')
  expect(parseChart('Am   Em | G\n[C] тест [D7]\ne|--0-1-2---|').chords).toEqual([
    'Am',
    'Em',
    'G',
    'C',
    'D7',
  ])
})
