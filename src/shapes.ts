import guitar from '@tombatossals/chords-db/lib/guitar.json'
import uke from '@tombatossals/chords-db/lib/ukulele.json'
import { note, parseNote, pc, type Naming } from './music'
export type Shape = {
  frets: number[]
  fingers: number[]
  barres: number[]
  baseFret: number
  midi: number[]
}
export type Chord = { key: string; suffix: string; positions: Shape[] }
export const books: Record<string, Chord[]> = {
  Гитара: Object.values(guitar.chords).flat(),
  Укулеле: Object.values(uke.chords).flat(),
}
const suffix = (s: string) => (s === 'major' ? '' : s === 'minor' ? 'm' : s)
export function display(c: Chord, naming: Naming = 'sharp') {
  return (
    note(parseNote(c.key), naming) +
    suffix(c.suffix).replace(/\/([A-G][#b]?)/, (_, bass) => '/' + note(parseNote(bass), naming))
  )
}
export function findChord(text: string, offset = 0, book = 'Гитара', simple = false) {
  const parts = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(
    text.replaceAll('♯', '#').replaceAll('♭', 'b'),
  )
  if (!parts) return
  const [, key, kind, bass] = parts
  const root = pc(parseNote(key) + offset)
  const wanted = simple
    ? /^m(?!aj)/.test(kind)
      ? 'm'
      : ''
    : kind === 'maj'
      ? ''
      : kind === 'min'
        ? 'm'
        : kind
  return books[book].find((c) => {
    if (parseNote(c.key) !== root) return false
    const [quality, slash] = suffix(c.suffix).split('/')
    return (
      wanted === quality &&
      (!bass || simple ? !slash : !!slash && parseNote(slash) === pc(parseNote(bass) + offset))
    )
  })
}
export function actual(shape: Shape) {
  return shape.frets.map((f) => (f > 0 ? f + shape.baseFret - 1 : f))
}
export function identify(values: number[], library: string) {
  const pattern = values.join(',')
  return books[library].filter((c) => c.positions.some((p) => actual(p).join(',') === pattern))
}
