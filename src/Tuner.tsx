import { useEffect, useRef, useState } from 'react'
import {
  AudioLines,
  Check,
  ChevronDown,
  ChevronRight,
  Heart,
  Guitar,
  Mic,
  MicOff,
  Minimize,
  Maximize,
  Volume2,
  SlidersHorizontal,
  RotateCcw,
  Activity,
  Plus,
  Ruler,
} from 'lucide-react'
import Intonation from './Intonation'
import { catalog, highTuning, initialFavorites, type Tuning } from './catalog'
import { chime, pluck, useInput } from './audio'
import { hz, midi, note, label, nearestString, signed, clamp } from './music'
import { A4, Modal, Step, Switch, useStore, type Props } from './common'
import { Library } from './Tunings'
import { Dial } from './Dial'

function Fork() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={20}
      height={20}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      <path d="M7 2v8a5 5 0 0 0 10 0V2M12 15v6" />
      <circle cx="12" cy="21" r="1" />
    </svg>
  )
}

export default function Tuner({ cfg, change }: Props) {
  const [custom, save] = useStore<Tuning[]>('custom', [])
  const [favorites, star] = useStore('stars', initialFavorites)
  const [id, setId] = useStore('tuning', catalog[0].id)
  const [chromatic, setChromatic] = useStore('chromatic', false)
  const [auto, setAuto] = useState(true)
  const [capo, setCapo] = useStore('capo', 0)
  const [index, pick] = useState(0)
  const [chromNote, setChromNote] = useState(69)
  const [done, mark] = useState<number[]>([])
  const [panel, setPanel] = useState('')
  const [playing, play] = useState(false)
  const [focus, expand] = useState(false)
  const timeout = useRef(0)
  const list = [...custom, ...catalog]
  const current = list.find((t) => t.id === id) ?? catalog[0]
  const strings = current.strings.map((v) => v + capo)
  const adjusted = strings.map((s, i) => s + (current.offsets?.[i] ?? 0) / 100)
  const count = strings.length
  const input = useInput(cfg.device, cfg.gate, cfg.a4)
  const { frame, state, error, toggle } = input
  const { level } = frame
  const frequency = panel === 'intonation' || playing ? null : frame.frequency
  const pitch = frequency ? midi(frequency, cfg.a4) : null
  const active =
    auto && pitch !== null ? nearestString(pitch, adjusted, index) : clamp(index, 0, count - 1)
  const target = chromatic ? (pitch === null ? chromNote : Math.round(pitch)) : strings[active]
  const tunedPitch = chromatic ? target : adjusted[active]
  const cents = pitch === null ? null : (pitch - tunedPitch) * 100
  const ok = cents !== null && Math.abs(cents) <= cfg.precision
  const tuned = ok && !playing
  const finished = done.length === count && !chromatic
  const close = () => setPanel('')
  const select = (t: Tuning) => {
    pick(0)
    setId(t.id)
    mark([])
    setAuto(true)
    setChromatic(false)
    setCapo(0)
    close()
  }
  function listen(i: number) {
    const pitch = chromatic ? i : adjusted[i]
    if (chromatic) setChromNote(pitch)
    else {
      pick(i)
      setAuto(false)
    }
    reference(pitch)
  }
  function reference(pitch: number) {
    pluck([pitch], cfg.a4)
    play(true)
    window.clearTimeout(timeout.current)
    timeout.current = window.setTimeout(() => play(false), 1810)
  }
  useEffect(() => () => window.clearTimeout(timeout.current), [])
  useEffect(() => {
    if (pitch === null) return
    if (chromatic) setChromNote(Math.round(pitch))
    else if (auto) pick(active)
  }, [active, auto, pitch, chromatic])
  const lastTone = useRef(0)
  useEffect(() => {
    if (!tuned) return
    const t = window.setTimeout(() => {
      if (!chromatic) setDone()
      if (cfg.chime && Date.now() - lastTone.current > 3200) {
        lastTone.current = Date.now()
        chime()
      }
    }, 330)
    function setDone() {
      mark((old) => (old.includes(active) ? old : [...old, active]))
    }
    return () => clearTimeout(t)
  }, [active, target, tuned, chromatic, cfg.chime])
  useEffect(() => mark([]), [cfg.a4, cfg.precision, capo, id])
  const drifted =
    !chromatic && cents !== null && Math.abs(cents) > cfg.precision * 2 && Math.abs(cents) < 80
  useEffect(() => {
    if (!drifted || !done.includes(active)) return
    const t = window.setTimeout(() => mark((old) => old.filter((i) => i !== active)), 550)
    return () => clearTimeout(t)
  }, [active, drifted, done])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !panel) expand(false)
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [panel])
  const live = state === 'live'
  const idle = state === 'off'
  const head = !chromatic && count === 6 && cfg.layout === 'head'
  const title = playing
    ? 'Эталонный звук'
    : finished && (ok || !frequency)
      ? 'Все струны настроены'
      : cents === null
        ? idle
          ? ''
          : live
            ? 'Сыграйте одну ноту'
            : 'Разрешите доступ к микрофону'
        : Math.abs(cents) > 320
          ? 'Звучит ' + label(Math.round(pitch!), cfg.naming) + ' · проверьте струну и октаву'
          : (ok ? 'Точно в тон' : cents < 0 ? 'Подтяните' : 'Ослабьте') +
            ' · ' +
            signed(Math.round(cents)) +
            ' ц.'
  const popular = favorites.map((key) => list.find((t) => t.id === key)).filter((t): t is Tuning => !!t)
  const leftSide = (i: number) => i < 3 !== cfg.left
  function stringBtn(i: number) {
    const selected = i === active
    const checked = done.includes(i)
    return (
      <button
        key={i}
        className={
          'string ' + (checked ? 'checked ' : '') + (head ? (leftSide(i) ? 'left' : 'right') : '')
        }
        style={head ? { top: [58.75, 41, 23.3, 23.3, 41, 58.75][i] + '%' } : {}}
        onClick={() => listen(i)}
        aria-pressed={selected}
        aria-label={'Струна ' + (count - i) + ' · ' + label(strings[i], cfg.naming)}
      >
        <span>{count - i}</span>
        <b className={note(strings[i], cfg.naming).length > 2 ? 'tiny' : ''}>
          {note(strings[i], cfg.naming)}
        </b>
        {checked && <Check />}
      </button>
    )
  }
  return (
    <main className={'tuner' + (focus ? ' focus' : '')}>
      <section className="toolbar">
        <div className="combo">
          <button onClick={() => setPanel('instruments')}>
            <Guitar />
            {current.instrument}
            <ChevronDown />
          </button>
          <button onClick={() => setPanel('tunings')}>
            <SlidersHorizontal />
            {current.name}
            <ChevronDown />
          </button>
        </div>
        <div className="modes">
          <button aria-pressed={!chromatic} onClick={() => setChromatic(false)}>
            <AudioLines />
            По струнам
          </button>
          <button aria-pressed={chromatic} onClick={() => setChromatic(true)}>
            <Activity />
            Хроматический
          </button>
        </div>
      </section>
      <section className={'stage' + (tuned ? ' tuned' : '')}>
        <div className="body">
          <div className="readout">
            <Dial
              target={target}
              freq={frequency ?? hz(tunedPitch, cfg.a4)}
              naming={cfg.naming}
              level={level}
              live={live}
              cents={cents}
              playing={playing}
            />
            <div className="actions">
              <button className={'mic ' + (idle ? 'accent' : 'secondary')} onClick={toggle}>
                {idle ? <Mic /> : <MicOff />}
                {idle ? 'Включить микрофон' : live ? 'Выключить микрофон' : 'Отменить'}
              </button>
              <button
                aria-label="Эталонная нота"
                title="Эталонная нота"
                className="sound icon"
                aria-pressed={playing}
                onClick={() => reference(tunedPitch)}
              >
                <Volume2 />
              </button>
            </div>
            <div className="message" role="status">
              {error ? (
                <span className="error">{error}</span>
              ) : (
                title ||
                (!chromatic && highTuning(current)
                  ? 'Высокий строй · проверьте калибр струн'
                  : 'Нажмите на ноту, чтобы услышать её')
              )}
            </div>
          </div>
          <div className="instrument">
            {head ? (
              <div className={'headstock' + (cfg.left ? ' mirror' : '')}>
                <img
                  src="./maple.webp"
                  alt="Головка грифа из графитового клёна с серебристыми струнами"
                  draggable="false"
                />
                {strings.map((_, i) => stringBtn(i))}
              </div>
            ) : chromatic ? (
              <div className="bank">
                <div className="bank-title">Все 12 нот</div>
                <div className="keys">
                  {Array.from({ length: 12 }, (_, i) => {
                    const n = target - (target % 12) + i
                    return (
                      <button key={i} aria-pressed={target === n} onClick={() => listen(n)}>
                        {note(n, cfg.naming)}
                      </button>
                    )
                  })}
                </div>
                <Step
                  value={Math.floor(chromNote / 12) - 1}
                  label="октаву"
                  min={1}
                  max={6}
                  set={(n) => setChromNote(12 * (n + 1) + (chromNote % 12))}
                  unit=" окт."
                />
              </div>
            ) : (
              <div className="bank">
                <div className="bank-title">{current.name}</div>
                <div className={'other-strings' + (cfg.left ? ' reverse' : '')}>
                  {strings.map((_, i) => stringBtn(i))}
                </div>
                <p>
                  Струна {count - active} · {label(target, cfg.naming)} ·{' '}
                  {hz(tunedPitch, cfg.a4).toFixed(2)} Гц
                </p>
              </div>
            )}
          </div>
        </div>
        <div className="stage-footer">
          {!chromatic && <Switch label="Автоопределение" on={auto} action={() => setAuto(!auto)} />}
          <button onClick={() => setPanel('a4')}>
            <Fork />
            A4 = {cfg.a4} Гц
            <ChevronDown />
          </button>
          {!chromatic && (
            <button onClick={() => setPanel('capo')}>
              <span className="capo" aria-hidden="true" />
              Капо <em>{capo || 'Выкл.'}</em>
              <ChevronDown />
            </button>
          )}
          {chromatic && <button onClick={() => setPanel('a4')}>Допуск ±{cfg.precision} ц.</button>}
          <div className="spacer" />
          {!chromatic && (
            <button
              className="intonation"
              title="Проверка мензуры"
              aria-label="Проверка мензуры"
              onClick={() => setPanel('intonation')}
            >
              <Ruler />
              <span>Мензура</span>
            </button>
          )}
          {!!done.length && !chromatic && (
            <button title="Сбросить прогресс" onClick={() => mark([])}>
              <RotateCcw />
              {done.length}/{count}
            </button>
          )}
          <button
            className="icon full"
            title={focus ? 'Свернуть' : 'Развернуть'}
            aria-label={focus ? 'Свернуть' : 'Развернуть'}
            onClick={() => expand(!focus)}
          >
            {focus ? <Minimize /> : <Maximize />}
          </button>
        </div>
      </section>
      {!chromatic && !focus && (
        <section className="favorites">
          <div className="fav-top">
            <h2>
              <Heart />
              Избранные строи
            </h2>
            <button onClick={() => setPanel('tunings')}>
              Все строи
              <ChevronRight />
            </button>
          </div>
          <div className="preset-list">
            {popular.map((t) => (
              <button
                key={t.id}
                aria-pressed={id === t.id}
                onClick={() => select(t)}
                title={t.instrument}
              >
                <b>{t.name}</b>
                <small>{t.strings.map((v) => note(v, cfg.naming)).join(' ')}</small>
              </button>
            ))}
            <button className="new" onClick={() => setPanel('edit')}>
              <Plus />
              Свой строй
            </button>
          </div>
        </section>
      )}
      {['instruments', 'tunings', 'edit'].includes(panel) && (
        <Library
          screen={panel}
          cfg={cfg}
          current={current}
          select={select}
          close={close}
          favorites={favorites}
          star={star}
          custom={custom}
          save={save}
        />
      )}
      {panel === 'a4' && (
        <Modal title="Калибровка" close={close}>
          <A4 cfg={cfg} change={change} />
          <input
            aria-label="Частота A4"
            type="range"
            min="400"
            max="480"
            value={cfg.a4}
            onChange={(e) => change({ a4: +e.target.value })}
          />
          <div className="chips">
            {[415, 432, 440, 442, 444].map((a4) => (
              <button key={a4} aria-pressed={cfg.a4 === a4} onClick={() => change({ a4 })}>
                {a4} Гц
              </button>
            ))}
          </div>
          <div className="line">
            Допуск
            <Step
              label="допуск"
              value={cfg.precision}
              min={1}
              max={10}
              unit=" ц."
              set={(precision) => change({ precision })}
            />
          </div>
          <button className="secondary wide" onClick={() => reference(69)}>
            <Volume2 />
            Послушать A4
          </button>
        </Modal>
      )}
      {panel === 'capo' && (
        <Modal title="Каподастр" close={close}>
          <p>Укажите лад с каподастром. Все целевые ноты поднимутся на выбранное число полутонов.</p>
          <div className="chips">
            {Array.from({ length: Math.min(12, 109 - Math.max(...current.strings)) + 1 }, (_, n) => (
              <button
                key={n}
                aria-pressed={capo === n}
                onClick={() => {
                  setCapo(n)
                  close()
                }}
              >
                {n || 'Выкл.'}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {panel === 'intonation' && (
        <Intonation cfg={cfg} input={input} strings={current.strings} start={active} close={close} />
      )}
    </main>
  )
}
