import { note, notes, type Naming } from './music'

export type Tuning = {
  id: string
  instrument: string
  name: string
  group: string
  strings: number[]
  offsets?: number[]
}
export const guitar = 'Гитара · 6 струн'
export const catalog: Tuning[] = []
const standard = notes('E2 A2 D3 G3 B3 E4')
export function highTuning(t: Tuning) {
  return (
    t.instrument === guitar && t.strings.length === 6 && t.strings.some((n, i) => n - standard[i] > 2)
  )
}
const shift = (values: number[], by: number) => values.map((n) => n + by)
function add(instrument: string, name: string, strings: string | number[], group = 'Основные') {
  const values = typeof strings === 'string' ? notes(strings) : strings
  const id = instrument + ':' + name
  catalog.push({ id, instrument, name, strings: values, group })
}
function six(name: string, strings: string | number[], group: string) {
  add(guitar, name, strings, group)
}
function family(instrument: string, base: number[], steps: number, dropSteps: number) {
  for (let i = 0; i <= steps; i++) {
    const values = shift(base, -i)
    add(
      instrument,
      i === 0 ? 'Стандартный' : note(values[0], 'flat') + ' Standard',
      values,
      i ? 'Пониженные' : 'Основные',
    )
  }
  for (let i = 0; i <= dropSteps; i++) {
    const values = shift(base, -i)
    values[0] -= 2
    add(instrument, 'Drop ' + note(values[0], i === 1 ? 'sharp' : 'flat'), values, 'Drop')
  }
}
family(guitar, standard, 11, 10)
for (let i = 0; i < 8; i++) {
  const v = shift(standard, -i)
  v[0] -= 2
  v[5] -= 2
  six('Double Drop ' + note(v[0]), v, 'Drop')
}
for (const i of [1, 2, 3, 4, 5])
  six(note(standard[0] + i) + ' Standard ↑' + i, shift(standard, i), 'Повышенные')
const open = {
  'Open D': 'D2 A2 D3 F#3 A3 D4',
  'Open G': 'D2 G2 D3 G3 B3 D4',
  'Open C': 'C2 G2 C3 G3 C4 E4',
  'Open E': 'E2 B2 E3 G#3 B3 E4',
  'Open A': 'E2 A2 C#3 E3 A3 E4',
  'Open A Slide': 'E2 A2 E3 A3 C#4 E4',
  'Open B': 'B1 F#2 B2 F#3 B3 D#4',
  'Open F': 'C2 F2 C3 F3 A3 F4',
  'Open F Slide': 'F2 A2 C3 F3 C4 F4',
  'Open C Overtones': 'C2 C3 G3 C4 E4 G4',
  'Open G Overtones': 'G1 G2 D3 G3 B3 D4',
  'Open C♯': 'C#2 G#2 C#3 F3 G#3 C#4',
  'Open Dm': 'D2 A2 D3 F3 A3 D4',
  'Open Em': 'E2 B2 E3 G3 B3 E4',
  'Open Gm': 'D2 G2 D3 G3 Bb3 D4',
  'Open Am': 'E2 A2 E3 A3 C4 E4',
  'Open Cm': 'C2 G2 C3 G3 C4 Eb4',
  'Open Fm': 'C2 F2 C3 F3 Ab3 F4',
  'Open Bm': 'B1 F#2 B2 F#3 B3 D4',
  'Open G6': 'D2 G2 D3 G3 B3 E4',
  'Open D6': 'D2 A2 D3 F#3 B3 D4',
  'Open C6': 'C2 A2 C3 G3 C4 E4',
  'Open D7': 'D2 A2 D3 F#3 A3 C4',
  'Open G7': 'D2 G2 D3 G3 B3 F4',
  'Open E7': 'E2 B2 E3 G#3 B3 D4',
  'Open Cmaj7': 'C2 G2 C3 G3 B3 E4',
  'Open Dmaj7': 'D2 A2 D3 F#3 A3 C#4',
  'Open Gmaj7': 'D2 G2 D3 G3 B3 F#4',
  'Open Dadd9': 'D2 A2 D3 F#3 A3 E4',
  'Open Cadd9': 'C2 G2 C3 G3 D4 E4',
  'Open Eadd9': 'E2 B2 E3 G#3 B3 F#4',
  'Open Gadd9': 'D2 G2 D3 G3 B3 A4',
  'Open Dm7': 'D2 A2 D3 F3 A3 C4',
  'Open Em7': 'E2 B2 E3 G3 B3 D4',
  'Open Gm7': 'D2 G2 D3 G3 Bb3 F4',
}
const modal = {
  DADGAD: 'D2 A2 D3 G3 A3 D4',
  DADADD: 'D2 A2 D3 A3 D4 D4',
  DADDAD: 'D2 A2 D3 D3 A3 D4',
  DADGCD: 'D2 A2 D3 G3 C4 D4',
  DADGAE: 'D2 A2 D3 G3 A3 E4',
  DADGDE: 'D2 A2 D3 G3 D4 E4',
  DGCGCD: 'D2 G2 C3 G3 C4 D4',
  'DGDGCD · Gsus4': 'D2 G2 D3 G3 C4 D4',
  'DGDGAD · Gsus2': 'D2 G2 D3 G3 A3 D4',
  'CGCGCD · Csus2': 'C2 G2 C3 G3 C4 D4',
  CGCGCC: 'C2 G2 C3 G3 C4 C4',
  CGCGGC: 'C2 G2 C3 G3 G3 C4',
  CGDGAD: 'C2 G2 D3 G3 A3 D4',
  CGDGCD: 'C2 G2 D3 G3 C4 D4',
  'CGCFGC · Csus4': 'C2 G2 C3 F3 G3 C4',
  'EAEABE · Esus4': 'E2 A2 E3 A3 B3 E4',
  EBEABE: 'E2 B2 E3 A3 B3 E4',
  EADEAE: 'E2 A2 D3 E3 A3 E4',
  'DADEAD · Dsus2': 'D2 A2 D3 E3 A3 D4',
  EAEEAE: 'E2 A2 E3 E3 A3 E4',
  DADGAC: 'D2 A2 D3 G3 A3 C4',
  DADAAD: 'D2 A2 D3 A3 A3 D4',
}
const other = {
  'FACGCE · Math Rock': 'F2 A2 C3 G3 C4 E4',
  'New Standard': 'C2 G2 D3 A3 E4 G4',
  Nashville: 'E3 A3 D4 G4 B3 E4',
  'Все кварты': 'E2 A2 D3 G3 C4 F4',
  'Все квинты': 'C2 G2 D3 A3 E4 B4',
  'Большие терции': 'E2 G#2 C3 E3 G#3 C4',
  'Малые терции': 'E2 G2 Bb2 Db3 E3 G3',
  Тритоны: 'C2 F#2 C3 F#3 C4 F#4',
  Лютневый: 'E2 A2 D3 F#3 B3 E4',
  'Ostrich D': 'D2 D2 D3 D3 D4 D4',
  'Ostrich D · 1–2–3': 'D2 D3 D3 D4 D4 D4',
  'Ostrich E': 'E2 E2 E3 E3 E4 E4',
  'C Standard с G': 'C2 F2 Bb2 Eb3 G3 G4',
  'Celtic C': 'C2 G2 D3 G3 A3 E4',
  'C Wahine': 'C2 G2 D3 G3 B3 E4',
  'G Wahine': 'D2 G2 D3 F#3 B3 D4',
  'Slack Key C': 'C2 G2 E3 G3 C4 E4',
  Fmaj7: 'F2 A2 C3 F3 C4 E4',
  'E Modal': 'E2 A2 D3 G3 A3 D4',
  'C Modal': 'C2 G2 C3 G3 Bb3 D4',
  DGDGAE: 'D2 G2 D3 G3 A3 E4',
  'Drop A · E Standard': 'A1 A2 D3 G3 B3 E4',
  'Drop C · E Standard': 'C2 A2 D3 G3 B3 E4',
  'Drop B · E Standard': 'B1 A2 D3 G3 B3 E4',
  'Drop G · E Standard': 'G1 A2 D3 G3 B3 E4',
}
for (const [group, entries] of [
  ['Открытые', open],
  ['Модальные', modal],
  ['Другие', other],
] as const)
  for (const [name, s] of Object.entries(entries)) six(name, s, group)
const seven = 'Гитара · 7 струн'
family(seven, notes('B1 E2 A2 D3 G3 B3 E4'), 6, 5)
add(seven, 'Русский · Open G', 'D2 G2 B2 D3 G3 B3 D4')
add(seven, 'Бразильский', 'C2 E2 A2 D3 G3 B3 E4')
add(seven, 'Все кварты', 'B1 E2 A2 D3 G3 C4 F4')
family('Гитара · 8 струн', notes('F#1 B1 E2 A2 D3 G3 B3 E4'), 5, 4)
family('Гитара · 9 струн', notes('C#1 F#1 B1 E2 A2 D3 G3 B3 E4'), 3, 2)
add('Гитара · 10 струн', 'Стандартный', 'G#0 C#1 F#1 B1 E2 A2 D3 G3 B3 E4')
for (const t of catalog.filter(
  (t) =>
    t.instrument === guitar &&
    [
      'Стандартный',
      'Drop D',
      'D Standard',
      'E♭ Standard',
      'Open G',
      'Open D',
      'DADGAD',
      'C Standard',
      'D♭ Standard',
      'Drop C♯',
      'Drop C',
      'Double Drop D',
      'Open C',
      'Open Dm',
      'Open Gm',
      'DGDGCD · Gsus4',
      'DADDAD',
      'CGCGCD · Csus2',
      'Open G6',
      'Open Dadd9',
    ].includes(t.name),
)) {
  add(
    'Гитара · 12 струн',
    t.name,
    t.strings.flatMap((v, i) => [v, i < 4 ? v + 12 : v]),
    t.group,
  )
}
family('Баритон', notes('B1 E2 A2 D3 F#3 B3'), 4, 3)
family('Бас · 4 струны', notes('E1 A1 D2 G2'), 6, 5)
family('Бас · 5 струн', notes('B0 E1 A1 D2 G2'), 3, 2)
family('Бас · 6 струн', notes('B0 E1 A1 D2 G2 C3'), 3, 2)
const more = [
  ['Укулеле', 'High G', 'G4 C4 E4 A4'],
  ['Укулеле', 'Low G', 'G3 C4 E4 A4'],
  ['Укулеле', 'Slack Key', 'G4 C4 E4 G4'],
  ['Укулеле', 'Баритон', 'D3 G3 B3 E4'],
  ['Укулеле', 'D Standard', 'A4 D4 F#4 B4'],
  ['Гиталеле', '', 'A2 D3 G3 C4 E4 A4'],
  ['Гитара · тенор', '', 'C3 G3 D4 A4'],
  ['Гитара · тенор', 'Chicago', 'D3 G3 B3 E4'],
  ['Балалайка', 'Прима', 'E4 E4 A4'],
  ['Балалайка', 'Гитарный', 'G3 B3 D4'],
  ['Домра', 'Малая', 'E4 A4 D5'],
  ['Мандолина', 'Унисонные пары', 'G3 G3 D4 D4 A4 A4 E5 E5'],
  ['Мандолина', 'По парам', 'G3 D4 A4 E5'],
  ['Банджо', 'Open G', 'G4 D3 G3 B3 D4'],
  ['Банджо', 'Open D', 'F#4 D3 F#3 A3 D4'],
  ['Банджо · тенор', 'Джазовый', 'C3 G3 D4 A4'],
  ['Банджо · тенор', 'Ирландский', 'G2 D3 A3 E4'],
  ['Кавакиньо', 'Бразильский', 'D4 G4 B4 D5'],
  ['Кавакиньо', 'Гитарный', 'D4 G4 B4 E5'],
  ['Фидл', 'Стандартный', 'G3 D4 A4 E5'],
  ['Фидл', 'Cross A', 'A3 E4 A4 E5'],
  ['Банджо', 'Double C', 'G4 C3 G3 C4 D4'],
  ['Банджо', 'Sawmill', 'G4 D3 G3 C4 D4'],
  ['Скрипка', '', 'G3 D4 A4 E5'],
  ['Альт', '', 'C3 G3 D4 A4'],
  ['Виолончель', '', 'C2 G2 D3 A3'],
  ['Контрабас', '', 'E1 A1 D2 G2'],
  ['Бузуки', 'Ирландский', 'G2 D3 A3 D4'],
  ['Чаранго', 'По парам', 'G4 C5 E4 A4 E5'],
]
for (const [inst, name, s] of more) add(inst, name || 'Стандартный', s)
export const instruments = [...new Set(catalog.map((t) => t.instrument))]
export const initialFavorites = ['Стандартный', 'Drop D', 'Drop C', 'DADGAD', 'Open G'].map(
  (n) => guitar + ':' + n,
)
export function matches(t: Tuning, term: string, mode: Naming) {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replaceAll('♯', '#')
      .replaceAll('♭', 'b')
      .replace(/[\s·-]/g, '')
  const aliases: Record<string, string> = {
    'E♭ Standard': 'Half step down Eb Standard D# Standard На полтона ниже',
    'D Standard': 'Full step down Whole step down На тон ниже',
    Стандартный: 'Standard',
    'Open D': 'Vestapol',
    'Open G': 'Spanish',
    DADGAD: 'Кельтский Celtic Dsus4 D Modal',
    'DGDGCD · Gsus4': 'G Modal',
    'F Standard ↑1': 'Plus1',
    'F♯ Standard ↑2': 'Plus2',
    'Open A Slide': 'Open A 2',
    'Drop C♯': 'Drop C Sharp',
    DADDAD: 'Double Daddy',
    'New Standard': 'NST',
    'Все кварты': 'All fourths All 4th',
    'Все квинты': 'All fifths',
    'Русский · Open G': 'Russian',
  }
  const root = note(t.strings[0])
  const flat = note(t.strings[0], 'flat')
  const alternate = root !== flat ? t.name.replace(flat, root) : t.name
  return [
    t.name,
    t.group,
    aliases[t.name] ?? '',
    t.strings.map((v) => note(v) + (Math.floor(v / 12) - 1)).join(''),
    alternate,
    t.name.replace(root, flat),
    ...([mode, 'sharp', 'flat'] as const).map((f) => t.strings.map((v) => note(v, f)).join('')),
  ].some((s) => norm(s).includes(norm(term)))
}
