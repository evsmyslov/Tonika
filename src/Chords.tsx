import { useState } from 'react'
import { Volume2, Heart, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { note, parseNote, label } from './music'
import { useStore, toggle, Options, type Props, type Config } from './common'
import { books, display, actual, identify, type Chord, type Shape } from './shapes'
import { pluck } from './audio'
export function Diagram({ shape, left = false }: { shape: Shape; left?: boolean }) {
  const { frets, barres, baseFret, fingers } = shape
  const n = frets.length
  const x = (i: number) => 110 + (left ? -1 : 1) * (i - (n - 1) / 2) * 31
  const y = (i: number) => 42 + (i - 0.5) * 35
  const size = Math.max(...frets, 4)
  return (
    <svg
      className="diagram"
      viewBox={'0 0 220 ' + (56 + 35 * size)}
      role="img"
      aria-label={
        'Лады ' +
        actual(shape)
          .map((f) => (f < 0 ? 'пропуск' : f))
          .join(', ')
      }
    >
      {Array.from({ length: size + 1 }, (_, i) => (
        <line
          key={i}
          x1={x(0)}
          y1={42 + i * 35}
          x2={x(n - 1)}
          y2={42 + i * 35}
          stroke={i === 0 && baseFret === 1 ? '#eee' : '#74747b'}
          strokeWidth={i === 0 && baseFret === 1 ? 4 : 1}
        />
      ))}
      {baseFret > 1 && (
        <text x={14} y={y(1) + 5} textAnchor="middle" fill="currentColor" fontSize={12}>
          {baseFret}
        </text>
      )}
      {frets.map((f, i) => (
        <g key={i}>
          <line
            x1={x(i)}
            x2={x(i)}
            y1={42}
            y2={42 + 35 * size}
            stroke="#aaaab2"
            strokeWidth={1.7 - i * 0.16}
          />
          {f <= 0 && (
            <text x={x(i)} y="28" fill="#eee" textAnchor="middle">
              {f === -1 ? '×' : '○'}
            </text>
          )}
        </g>
      ))}
      {barres.map((b) => (
        <line
          key={b}
          x1={x(frets.indexOf(b))}
          y1={y(b)}
          x2={x(frets.lastIndexOf(b))}
          y2={y(b)}
          stroke="var(--orange)"
          strokeWidth="21"
          strokeLinecap="round"
        />
      ))}
      {frets.map(
        (f, i) =>
          f > 0 && (
            <g key={i}>
              <circle cx={x(i)} cy={y(f)} r="11" fill="var(--orange)" />
              <text
                x={x(i)}
                y={y(f) + 4.5}
                fill="#191919"
                fontSize="13"
                fontWeight="800"
                textAnchor="middle"
              >
                {fingers[i] || ''}
              </text>
            </g>
          ),
      )}
    </svg>
  )
}
export function Card({ chord, cfg, capo = 0 }: { chord: Chord; cfg: Config; capo?: number }) {
  const [i, set] = useState(0)
  const pos = chord.positions[i] ?? chord.positions[0]
  return (
    <div className="card">
      <div className="bar">
        <button
          aria-label="Предыдущая позиция"
          className="icon"
          disabled={!i}
          onClick={() => set(i - 1)}
        >
          <ChevronLeft />
        </button>
        <h2>{display(chord, cfg.naming)}</h2>
        <button
          aria-label="Следующая позиция"
          className="icon"
          disabled={i >= chord.positions.length - 1}
          onClick={() => set(i + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      <small>
        Позиция {i + 1} из {chord.positions.length}
      </small>
      <Diagram shape={pos} left={cfg.left} />
      <p>{pos.midi.map((n) => label(n + capo, cfg.naming)).join(' · ')}</p>
      <button
        className="accent"
        onClick={() =>
          pluck(
            pos.midi.map((n) => n + capo),
            cfg.a4,
          )
        }
      >
        <Volume2 />
        Послушать
      </button>
      <p>
        × пропустить · ○ открытая струна
        <br />
        1–4 от указательного пальца до мизинца
      </p>
    </div>
  )
}
export default function Chords({ cfg }: Props) {
  const [book, select] = useStore('book', 'Гитара')
  const [root, setRoot] = useState(0)
  const [type, choose] = useState('major')
  const [tab, set] = useState('Библиотека')
  const [query, search] = useState('')
  const [saved, save] = useStore<string[]>('chords', [])
  const [frets, put] = useState([-1, 3, 2, 0, 1, 0])
  const name = (c: Chord) => display(c, cfg.naming)
  const key = (c: Chord) => book + display(c)
  const current =
    books[book].find((c) => parseNote(c.key) === root && c.suffix === type) ?? books[book][0]
  const filtered = books[book].filter((c) =>
    tab === 'Избранное'
      ? saved.includes(key(c))
      : query
        ? [name(c), display(c), display(c, 'flat')].some((s) =>
            s
              .toLowerCase()
              .replaceAll('♯', '#')
              .replaceAll('♭', 'b')
              .startsWith(query.toLowerCase().trim().replaceAll('♯', '#').replaceAll('♭', 'b')),
          )
        : parseNote(c.key) === root,
  )
  const found = identify(frets, book)
  function pick(c: Chord) {
    setRoot(parseNote(c.key))
    choose(c.suffix)
  }
  return (
    <main>
      <div className="bar">
        <h1>Аккорды</h1>
        <Options
          items={['Гитара', 'Укулеле']}
          value={book}
          set={(b) => {
            select(b)
            choose('major')
            put(b === 'Гитара' ? [-1, 3, 2, 0, 1, 0] : [0, 0, 0, 3])
          }}
        />
      </div>
      <div className="columns">
        <section className="sheet">
          <Options items={['Библиотека', 'Избранное', 'По ладам']} value={tab} set={set} />
          {tab === 'По ладам' ? (
            <>
              <p>
                Укажите лады от последней струны к первой. Поиск проверяет точные аппликатуры из
                библиотеки.
              </p>
              <div className="bar wrap">
                {Array.from({ length: book === 'Гитара' ? 6 : 4 }, (_, i) => (
                  <label key={i} className="stack">
                    № {(book === 'Гитара' ? 6 : 4) - i}
                    <select
                      value={frets[i] ?? -1}
                      onChange={(e) => {
                        const a = frets.slice()
                        a[i] = +e.target.value
                        put(a)
                      }}
                    >
                      {Array.from({ length: 17 }, (_, n) => (
                        <option value={n - 1} key={n}>
                          {n === 0 ? '×' : n - 1}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <div className="chips">
                {found.length ? (
                  found.map((c) => (
                    <button key={key(c)} onClick={() => pick(c)}>
                      {name(c)}
                    </button>
                  ))
                ) : (
                  <p>Точного совпадения нет.</p>
                )}
              </div>
            </>
          ) : (
            <>
              {tab === 'Библиотека' && (
                <>
                  <label className="search">
                    <Search />
                    <input
                      aria-label="Поиск аккорда"
                      type="search"
                      value={query}
                      placeholder="Например, Am7"
                      onChange={(e) => search(e.target.value)}
                    />
                  </label>
                  <div className="chips roots">
                    {Array.from({ length: 12 }, (_, i) => (
                      <button
                        key={i}
                        aria-pressed={root === i && !query}
                        onClick={() => {
                          setRoot(i)
                          choose('major')
                          search('')
                        }}
                      >
                        {note(i, cfg.naming)}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <div className="chips chords">
                {filtered.map((c) => (
                  <button key={key(c)} aria-pressed={c === current} onClick={() => pick(c)}>
                    {name(c)}
                  </button>
                ))}
                {!filtered.length && (
                  <p>
                    {tab === 'Избранное'
                      ? 'Нажмите на сердце рядом с аккордом, чтобы добавить его.'
                      : 'Ничего не найдено'}
                  </p>
                )}
              </div>
            </>
          )}
        </section>
        <section className="sheet centered">
          <button
            aria-label="Сохранить аккорд"
            className="icon heart"
            aria-pressed={saved.includes(key(current))}
            onClick={() => save(toggle(saved, key(current)))}
          >
            <Heart fill={saved.includes(key(current)) ? 'currentColor' : 'none'} />
          </button>
          <Card key={key(current)} chord={current} cfg={cfg} />
        </section>
      </div>
    </main>
  )
}
