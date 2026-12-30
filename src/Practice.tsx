import { useEffect, useState } from 'react'
import { Check, ChevronRight, Ear, Mic, Volume2 } from 'lucide-react'
import { Card, Diagram } from './Chords'
import { display, findChord } from './shapes'
import { useStore, toggle, Options, type Props } from './common'
import { chordScore } from './detection'
import { pluck, useInput } from './audio'
const lessons = [
  [
    'Открытые струны',
    'Em',
    'Сядьте ровно, поставьте большой палец за грифом. Сыграйте по одной открытой струне от шестой до первой. Дайте каждой прозвучать и приглушите её. Сравните звук с эталоном в тюнере.',
  ],
  [
    'Первые аккорды',
    'Am',
    'Зажмите струны по схеме ближе к металлическим порожкам. Поставьте пальцы на кончики. Проведите медиатором от пятой струны к первой. Если звук глухой, проверьте соседние струны по одной.',
  ],
  [
    'Смена позиций',
    'C',
    'Перейдите из Am в C. На гитаре оставьте на месте указательный и средний пальцы, а безымянный перенесите на третий лад пятой струны. Меняйте аккорд на каждые четыре удара метронома при 60 ударах в минуту.',
  ],
  [
    'Ровный бой',
    'G',
    'Выберите в метрономе размер 4/4 и темп 70. Сначала играйте вниз на каждую долю. Затем добавьте движение вверх между щелчками. Сохраняйте амплитуду кисти при пропуске удара.',
  ],
  [
    'Баррэ',
    'F',
    'Поверните указательный палец немного на бок и прижмите струны на первом ладу. Сначала добейтесь чистого звука на двух тонких струнах. Добавляйте струны постепенно. Дайте руке отдохнуть, если чувствуете напряжение.',
  ],
  [
    'Квинты',
    'E',
    'Зажмите только второй лад пятой и четвёртой струн. Вместе с открытой шестой получится E5. Приглушите три тонкие струны. Сравните звучание с полным E на схеме.',
  ],
  [
    'Септаккорды',
    'D7',
    'Сравните D и D7. Сыграйте каждую струну отдельно, затем проведите по всем звучащим струнам от четвёртой к первой. Попробуйте опознать D7 на слух.',
  ],
  [
    'Задержания',
    'Asus4',
    'Сравните A и Asus4. На гитаре поднимите ноту второй струны со второго лада на третий, затем вернитесь. Научитесь различать эти два созвучия без подсказок.',
  ],
]
const pool = 'C D E F G A B Am Em Dm Bm F#m D7 A7 E7 G7 Cmaj7 Am7 Asus4'.split(' ')
export default function Practice({ cfg }: Props) {
  const [book, setBook] = useStore('practiceBook', 'Гитара')
  const [mode, change] = useState('Уроки')
  const [passed, complete] = useStore<number[]>('passed', [])
  const [index, lesson] = useState(() =>
    Math.max(
      0,
      lessons.findIndex((_, i) => !passed.includes(i)),
    ),
  )
  const [set, choose] = useStore('practiceSet', ['C', 'G', 'Am', 'Em', 'D', 'A'])
  const [round, next] = useState(0)
  const [answer, respond] = useState('')
  const [target, ask] = useState(set[0])
  const [score, add] = useStore('score', { wins: 0, tries: 0 })
  const [visible, show] = useState(true)
  const input = useInput(cfg.device, cfg.gate, cfg.a4, true)
  const c = findChord(target, 0, book) ?? findChord('C', 0, book)!
  const pos = c.positions[0]
  const listen = () => pluck(pos.midi, cfg.a4)
  const match = chordScore(input.frame.power, pos.midi) > 0.69
  const play = mode === 'Сыграть' || mode === 'По памяти'
  function answerNow(key: string) {
    if (answer) return
    respond(key)
    add((s) => ({ tries: s.tries + 1, wins: s.wins + Number(key === target) }))
  }
  useEffect(() => {
    if (!match || !play || answer || (mode === 'По памяти' && visible)) return
    const id = setTimeout(() => answerNow(target), 180)
    return () => clearTimeout(id)
  }, [match, mode, answer, target, visible, play])
  useEffect(() => {
    if (mode !== 'По памяти') return
    show(true)
    const timer = setTimeout(() => show(false), 3500)
    return () => clearTimeout(timer)
  }, [mode, round])
  function begin(m: string, b = book) {
    input.stop()
    change(m)
    next((i) => i + 1)
    respond('')
    const list = set.filter((v) => v !== target)
    const n = list[Math.floor(Math.random() * list.length)] ?? set[0]
    ask(n)
    if (m === 'На слух') pluck(findChord(n, 0, b)!.positions[0].midi, cfg.a4)
  }
  const [title, symbol, body] = lessons[index]
  return (
    <main>
      <div className="bar">
        <h1>Практика</h1>
        <small>
          Верно {score.wins} из {score.tries}
        </small>
      </div>
      <div className="columns">
        <section className="sheet">
          <h2>
            Курс для гитары · {passed.length}/{lessons.length}
          </h2>
          <progress value={passed.length} max={lessons.length} />
          {lessons.map(([name], i) => (
            <button
              className="line course"
              key={name}
              aria-pressed={mode === 'Уроки' && i === index}
              onClick={() => {
                lesson(i)
                begin('Уроки')
              }}
            >
              <span>
                {i + 1}. {name}
              </span>
              {passed.includes(i) ? <Check /> : <ChevronRight />}
            </button>
          ))}
          <h2 className="space">
            <Ear />
            Тренажёры
          </h2>
          <Options
            items={['Гитара', 'Укулеле']}
            value={book}
            set={(s) => {
              setBook(s)
              begin('По схеме', s)
            }}
          />
          <div className="chips">
            {['По схеме', 'На слух', 'Сыграть', 'По памяти', 'Свой набор'].map((m) => (
              <button key={m} aria-pressed={m === mode} onClick={() => begin(m)}>
                {m}
              </button>
            ))}
          </div>
        </section>
        <section className="sheet centered">
          {mode === 'Уроки' ? (
            <>
              <h2>{title}</h2>
              <p>{body}</p>
              <Card chord={findChord(symbol)!} cfg={cfg} key={symbol} />
              <button
                className="secondary"
                onClick={() => {
                  complete((p) => (p.includes(index) ? p : [...p, index]))
                  const i = lessons.findIndex((_, i) => i !== index && !passed.includes(i))
                  if (i >= 0) lesson(i)
                  else begin('По схеме')
                }}
              >
                <Check />
                Завершить урок
              </button>
            </>
          ) : mode === 'Свой набор' ? (
            <>
              <h2>Аккорды для тренировок</h2>
              <p>Выберите минимум два аккорда.</p>
              <div className="chips">
                {pool.map((s) => (
                  <button
                    key={s}
                    disabled={set.length === 2 && set.includes(s)}
                    aria-pressed={set.includes(s)}
                    onClick={() => choose(toggle(set, s))}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <button className="accent" onClick={() => begin('По схеме')}>
                Начать
              </button>
            </>
          ) : (
            <>
              <h2>
                {play
                  ? mode === 'По памяти' && !visible && !answer
                    ? 'Повторите по памяти'
                    : 'Сыграйте ' + display(c, cfg.naming)
                  : 'Угадайте аккорд'}
              </h2>
              {(mode === 'По схеме' ||
                mode === 'Сыграть' ||
                (mode === 'По памяти' && visible) ||
                answer) && <Diagram shape={pos} left={cfg.left} />}
              {mode === 'На слух' && (
                <button className="secondary space" onClick={listen}>
                  <Volume2 />
                  Повторить
                </button>
              )}
              {play ? (
                <>
                  <p>
                    Играйте на инструменте в стандартном строе. Проверка по микрофону оценивает состав
                    нот приблизительно.
                  </p>
                  <button className="secondary" onClick={input.toggle}>
                    <Mic />
                    {input.state === 'off' ? 'Включить микрофон' : 'Остановить'}
                  </button>
                  <p className="error">{input.error}</p>
                  {!answer && <button onClick={() => answerNow('skip')}>Показать ответ</button>}
                </>
              ) : (
                <div className="chips">
                  {set.map((s) => (
                    <button
                      disabled={!!answer}
                      key={s}
                      aria-pressed={answer === s}
                      onClick={() => answerNow(s)}
                    >
                      {display(findChord(s, 0, book)!, cfg.naming)}
                    </button>
                  ))}
                </div>
              )}
              {answer && (
                <>
                  <h3>{answer === target ? 'Верно!' : 'Ответ — ' + display(c, cfg.naming)}</h3>
                  <button className="accent" onClick={() => begin(mode)}>
                    Следующий <ChevronRight />
                  </button>
                </>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  )
}
