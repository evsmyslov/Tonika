export type Naming = 'sharp' | 'flat' | 'ru'
export const names = {
  sharp: 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' '),
  flat: 'C D♭ D E♭ E F G♭ G A♭ A B♭ B'.split(' '),
  ru: 'До До♯ Ре Ре♯ Ми Фа Фа♯ Соль Соль♯ Ля Ля♯ Си'.split(' '),
}
export const pc = (n: number) => ((n % 12) + 12) % 12
export const note = (n: number, mode: Naming = 'sharp') => names[mode][pc(n)]
export const octave = (n: number) => Math.floor(n / 12) - 1
export const label = (n: number, mode: Naming = 'sharp') => note(n, mode) + octave(n)
export const hz = (n: number, a = 440) => a * 2 ** ((n - 69) / 12)
export const midi = (f: number, a = 440) => 69 + 12 * Math.log2(f / a)
export const parseNote = (name: string) => {
  const match = /^([A-G])([#♯b♭]?)(\d)?$/.exec(name)
  if (!match) throw new Error('Неверная нота ' + name)
  const [, letter, acc, oct] = match
  return (
    names.sharp.indexOf(letter) +
    (acc ? ('♯#'.includes(acc) ? 1 : -1) : 0) +
    (oct === undefined ? 0 : 12 * (Number(oct) + 1))
  )
}
export const notes = (s: string) => s.split(' ').map(parseNote)
export function nearestString(pitch: number, strings: number[], prev = 0) {
  return strings.reduce(
    (best, n, i) => (Math.abs(n - pitch) < Math.abs(strings[best] - pitch) ? i : best),
    strings[prev] === undefined ? 0 : prev,
  )
}
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))
export function signed(value: number) {
  return value > 0 ? '+' + value : String(value).replace('-', '−')
}
