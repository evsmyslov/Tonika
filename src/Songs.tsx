import { useState, useEffect, useRef, useMemo } from 'react'
import {
  Heart,
  Plus,
  Search,
  Mic,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Pencil,
  RotateCcw,
} from 'lucide-react'
import { Modal, Options, Step, Switch, toggle, useStore, type Props, type Config } from './common'
import { Card } from './Chords'
import { display, findChord, type Chord } from './shapes'
import { parseChart, exercises, type Song } from './chart'
import { useInput, pluck, silence } from './audio'
import { chordScore } from './detection'
export default function Songs({ cfg }: Props) {
  const [songs, save] = useStore<Song[]>('songs', [])
  const [stars, star] = useStore<string[]>('songStars', [])
  const [history, visit] = useStore<string[]>('history', [])
  const [current, open] = useState<Song>()
  const [filter, choose] = useState('Все')
  const [query, search] = useState('')
  const [edit, set] = useState<Song>()
  const [remove, del] = useState('')
  const [error, report] = useState('')
  const all = [...songs, ...exercises]
  const filtered = (
    filter === 'Недавние'
      ? history.map((id) => all.find((s) => s.id === id)).filter((s): s is Song => !!s)
      : all
  ).filter(
    (s) =>
      (filter !== 'Избранное' || stars.includes(s.id)) &&
      (s.title + ' ' + s.artist).toLowerCase().includes(query.toLowerCase()),
  )
  function show(s: Song) {
    visit([s.id, ...history.filter((id) => id !== s.id)].slice(0, 50))
    open(s)
  }
  if (current) return <Player song={current} cfg={cfg} back={() => open(undefined)} />
  return (
    <main className="collection">
      <div className="bar">
        <h1>Песни</h1>
        <button
          className="accent"
          onClick={() => {
            report('')
            set({ id: crypto.randomUUID(), title: '', artist: '', text: '' })
          }}
        >
          <Plus />
          Добавить
        </button>
      </div>
      <section className="sheet">
        <Options items={['Все', 'Избранное', 'Недавние']} value={filter} set={choose} />
        <label className="search">
          <Search />
          <input
            type="search"
            placeholder="Название или исполнитель"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        {filtered.map((s) => (
          <div className="row" key={s.id}>
            <button className="row-main" onClick={() => show(s)}>
              <b>{s.title}</b>
              <small>{s.artist || 'Мои песни'}</small>
            </button>
            {songs.includes(s) && (
              <>
                <button
                  aria-label="Изменить песню"
                  className="icon"
                  onClick={() => {
                    report('')
                    set(s)
                  }}
                >
                  <Pencil />
                </button>
                <button
                  className={remove === s.id ? 'danger' : 'icon'}
                  aria-label="Удалить песню"
                  onClick={() => {
                    if (remove !== s.id) del(s.id)
                    else {
                      save(songs.filter((a) => a !== s))
                      visit(history.filter((v) => v !== s.id))
                      star(stars.filter((v) => v !== s.id))
                      del('')
                    }
                  }}
                >
                  {remove === s.id ? 'Удалить?' : <Trash2 />}
                </button>
              </>
            )}
            <button
              className="icon"
              aria-label="В избранное"
              aria-pressed={stars.includes(s.id)}
              onClick={() => star(toggle(stars, s.id))}
            >
              <Heart fill={stars.includes(s.id) ? 'currentColor' : 'none'} />
            </button>
          </div>
        ))}
        {!filtered.length && <p>Ничего не найдено</p>}
        <p>Добавьте свои песни или выберите упражнение. Коллекция хранится в этом браузере.</p>
      </section>
      {edit && (
        <Modal title="Текст и аккорды" close={() => set(undefined)}>
          <label className="stack">
            Название
            <input
              value={edit.title}
              maxLength={100}
              onChange={(e) => set({ ...edit, title: e.target.value })}
            />
          </label>
          <label className="stack">
            Исполнитель
            <input
              value={edit.artist}
              maxLength={100}
              onChange={(e) => set({ ...edit, artist: e.target.value })}
            />
          </label>
          <label className="stack">
            Из файла · TXT, ChordPro
            <input
              type="file"
              accept=".txt,.cho,.chordpro,.crd,.pro"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                if (file.size > 150000) {
                  report('Максимальный размер 150 КБ')
                  return
                }
                const text = await file.text()
                set({ ...edit, text, title: edit.title || file.name.replace(/\.[^.]+$/, '') })
                report('')
              }}
            />
          </label>
          <label className="stack">
            Текст, аккорды или табулатура
            <textarea
              maxLength={150000}
              value={edit.text}
              placeholder="Аккорды отдельной строкой или в квадратных скобках, например [Am] рядом с текстом"
              rows={8}
              onChange={(e) => set({ ...edit, text: e.target.value })}
            />
          </label>
          <p className="error">{error}</p>
          <button
            className="accent wide"
            disabled={!edit.text.trim() || !edit.title.trim()}
            onClick={() => {
              save([edit, ...songs.filter((s) => s.id !== edit.id)])
              set(undefined)
              choose('Все')
              search('')
            }}
          >
            Сохранить
          </button>
        </Modal>
      )}
    </main>
  )
}
function Player({ song, cfg, back }: { song: Song; cfg: Config; back: () => void }) {
  const [shift, transpose] = useState(0)
  const [capo, move] = useState(0)
  const [simple, simplify] = useState(false)
  const [bpm, set] = useState(80)
  const [playing, run] = useState(false)
  const [guide, hear] = useState(false)
  const [index, pick] = useState(0)
  const [modal, show] = useState<Chord>()
  const [media, attach] = useState('')
  const chart = useRef<HTMLDivElement>(null)
  const parsed = useMemo(() => parseChart(song.text), [song])
  const slots = useMemo(
    () => parsed.chords.map((code) => findChord(code, shift - capo, 'Гитара', simple)),
    [parsed, shift, capo, simple],
  )
  const ok = slots.length > 0 && slots.every(Boolean)
  const input = useInput(cfg.device, cfg.gate, cfg.a4, true)
  const shape = slots[index]?.positions[0]
  const smart = input.state !== 'off'
  const match =
    !!shape &&
    chordScore(
      input.frame.power,
      shape.midi.map((n) => n + capo),
    ) > 0.68
  const waitForRelease = useRef(false)
  const [end, finish] = useState(false)
  const reset = () => {
    finish(false)
    pick(0)
    if (chart.current) chart.current.scrollTop = 0
  }
  function advance() {
    if (index + 1 === slots.length) {
      run(false)
      input.stop()
      finish(true)
    } else pick(index + 1)
  }
  useEffect(
    () => () => {
      if (media) URL.revokeObjectURL(media)
    },
    [media],
  )
  useEffect(() => {
    chart.current
      ?.querySelector('[aria-current]')
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [index])
  useEffect(() => {
    if (!playing) return
    if (!slots.length) {
      const id = setInterval(() => {
        const div = chart.current!
        div.scrollTop += 1
        if (div.scrollTop + div.clientHeight >= div.scrollHeight - 1) run(false)
      }, 3000 / bpm)
      return () => clearInterval(id)
    }
    if (guide && shape)
      pluck(
        shape.midi.map((n) => n + capo),
        cfg.a4,
        0.035,
        Math.min(1.8, 200 / bpm),
      )
    const timer = setTimeout(advance, 240000 / bpm)
    return () => {
      clearTimeout(timer)
      silence()
    }
  }, [playing, bpm, guide, index, shape, capo, cfg.a4, slots.length])
  useEffect(() => {
    if (!smart || !match) {
      waitForRelease.current = false
      return
    }
    if (waitForRelease.current) return
    const timer = setTimeout(() => {
      waitForRelease.current = true
      advance()
    }, 160)
    return () => clearTimeout(timer)
  }, [match, smart, index])
  return (
    <main>
      <button className="back" onClick={back}>
        <ChevronLeft />
        Песни
      </button>
      <h1>{song.title}</h1>
      <div className="columns player">
        <section className="sheet">
          <div className="bar wrap">
            <button
              className="accent"
              disabled={smart}
              onClick={() => {
                if (end) reset()
                run(!playing)
              }}
            >
              {playing ? <Pause /> : <Play />}
              {playing ? 'Пауза' : 'Старт'}
            </button>
            <button className="icon" aria-label="В начало" onClick={reset}>
              <RotateCcw />
            </button>
            {ok && (
              <button
                className="secondary"
                disabled={playing}
                onClick={() => {
                  if (end) reset()
                  input.toggle()
                }}
              >
                <Mic />
                {smart ? 'Остановить' : 'Следить за игрой'}
              </button>
            )}
          </div>
          <p className="error">{input.error}</p>
          <div className="chart" ref={chart}>
            {parsed.lines.map((line, i) => (
              <div key={i} className={line.tab ? 'tablature' : ''}>
                {line.chunks.map(({ text, idx }, j) => {
                  const c = slots[idx]
                  return c ? (
                    <button
                      aria-current={index === idx ? 'step' : undefined}
                      key={j}
                      onClick={() => {
                        pick(idx)
                        finish(false)
                        show(c)
                      }}
                    >
                      {display(c, cfg.naming)}
                    </button>
                  ) : (
                    text
                  )
                })}
              </div>
            ))}
          </div>
          {!!slots.length && (
            <div className="bar">
              <button
                className="icon"
                aria-label="Назад"
                disabled={!index}
                onClick={() => {
                  pick(index - 1)
                  finish(false)
                }}
              >
                <ChevronLeft />
              </button>
              {end ? 'Готово' : index + 1 + ' / ' + slots.length}
              <button
                className="icon"
                aria-label="Вперёд"
                disabled={index === slots.length - 1}
                onClick={advance}
              >
                <ChevronRight />
              </button>
            </div>
          )}
          <p>
            {smart
              ? 'Сыграйте выделенный аккорд. Для повторных аккордов сделайте паузу между ударами.'
              : slots.length
                ? 'Четыре доли на аккорд. Нажмите на аккорд, чтобы открыть схему.'
                : 'Прокрутка текста зависит от темпа.'}
          </p>
          {!ok && !!slots.length && (
            <p>Для части аккордов нет аппликатуры в этой тональности. Попробуйте упрощение.</p>
          )}
        </section>
        <section className="sheet">
          <div className="line">
            Темп
            <Step label="темп" min={30} max={240} value={bpm} set={set} />
          </div>
          <input
            type="range"
            min="30"
            max="240"
            aria-label="Темп"
            value={bpm}
            onChange={(e) => set(+e.target.value)}
          />
          {!!slots.length && (
            <>
              <div className="line">
                Тональность
                <Step label="тональность" min={-12} max={12} value={shift} set={transpose} />
              </div>
              <div className="line">
                Капо
                <Step label="капо" min={0} max={12} value={capo} set={move} />
              </div>
              <Switch label="Упростить аккорды" on={simple} action={() => simplify(!simple)} />
              {ok && <Switch label="Озвучивать аккорды" on={guide} action={() => hear(!guide)} />}
            </>
          )}
          <label className="stack">
            Своя фонограмма или видео
            <input
              type="file"
              accept="audio/*,video/*"
              onChange={(e) => {
                if (e.target.files?.[0]) attach(URL.createObjectURL(e.target.files[0]))
              }}
            />
          </label>
          {media && <video controls playsInline src={media} />}
          <p>
            Файл доступен до выхода из песни. Управление воспроизведением отдельное. Табулатуры
            отображаются без транспонирования.
          </p>
        </section>
      </div>
      {modal && (
        <Modal close={() => show(undefined)} title="Аппликатура">
          <Card cfg={cfg} capo={capo} chord={modal} />
        </Modal>
      )}
    </main>
  )
}
