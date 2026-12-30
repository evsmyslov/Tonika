import { findChord } from './shapes'
export type Song = { id: string; title: string; artist: string; text: string }
export const exercises: Song[] = [
  {
    id: 'open',
    title: 'Открытые аккорды',
    artist: 'Упражнение · смена позиции',
    text: '[Am]     [C]     [Am]     [C]\n\n[Em]     [G]     [Em]     [G]\n\n[Dm]     [D]     [Dm]     [D]',
  },
  {
    id: 'seventh',
    title: 'Добавляем септиму',
    artist: 'Упражнение · слух',
    text: '[A]     [A7]     [A]     [A7]\n\n[E]     [E7]     [E]     [E7]\n\n[D]     [D7]     [D]     [D7]',
  },
  {
    id: 'tab',
    title: 'Разминка 1–2–3–4',
    artist: 'Табулатура · координация',
    text: 'e|---------------------1234-|\nB|-----------------1234-----|\nG|-------------1234---------|\nD|---------1234-------------|\nA|-----1234-----------------|\nE|-1234---------------------|',
  },
]
export function parseChart(text: string) {
  const chords: string[] = []
  const lines = text.split(/\r?\n/).map((row) => {
    const tab = /^\s*[a-gA-G]?[#b]?\|[-\d]/.test(row)
    const tokens = row.split(/([\s|]+)/)
    const bare = !tab && tokens.every((t) => !t || /^[\s|]+$/.test(t) || !!findChord(t))
    const chunks = (bare ? tokens : row.split(/(\[[^\]\n]{1,20}\])/)).map((t) => {
      const code = bare ? t : t.startsWith('[') && t.endsWith(']') ? t.slice(1, -1) : ''
      if (code && findChord(code)) {
        chords.push(code)
        return { text: t, idx: chords.length - 1 }
      }
      return { text: t, idx: -1 }
    })
    return { tab, chunks }
  })
  return { chords, lines }
}
