import { useEffect, useRef, useState } from 'react'
import { Hand, Pause, Play } from 'lucide-react'
import { audio, clickTone } from './audio'
import { useStore, Step } from './common'
import { clamp } from './music'

export default function Metronome() {
  const [bpm, set] = useStore('tempo', 100)
  const [meter, time] = useStore('meter', '4/4')
  const [division, divide] = useStore('division', 1)
  const [volume, change] = useStore('volume', 60)
  const [style, choose] = useStore('rhythm', 'Щелчок')
  const [accents, accent] = useStore<number[]>('accents', [0])
  const [run, play] = useState(false)
  const [beat, light] = useState(-1)
  const taps = useRef<number[]>([])
  const size = parseInt(meter)
  function tap() {
    const t = performance.now()
    const a = (taps.current = t - taps.current.at(-1)! > 2100 ? [t] : [...taps.current.slice(-5), t])
    if (a.length > 1) set(clamp(Math.round((60000 * (a.length - 1)) / (t - a[0])), 30, 240))
  }
  useEffect(() => {
    if (!run) {
      light(-1)
      return
    }
    const c = audio()
    let at = c.currentTime + 0.035,
      i = 0
    const nodes = new Set<AudioScheduledSourceNode>(),
      timers = new Set<number>()
    const step = 60 / bpm / division
    function schedule() {
      if (at < c.currentTime - 0.1) at = c.currentTime + 0.01
      while (at < c.currentTime + 0.105) {
        const pos = Math.floor(i / division) % size,
          sub = i % division === 0,
          high = accents.includes(pos) && sub
        const kick = (style === 'Рок' && pos % 2 === 0) || (style === 'Пульс' && high)
        const osc = clickTone(
          c,
          at,
          sub ? (kick ? 115 : style === 'Рок' ? 320 : high ? 1480 : 920) : 720,
          Math.max(0.001, volume / 320) * (sub ? (high ? 1 : 0.68) : 0.27),
          kick ? 0.14 : 0.06,
        )
        nodes.add(osc)
        osc.onended = () => nodes.delete(osc)
        if (sub) {
          const id = window.setTimeout(
            () => {
              light(pos)
              timers.delete(id)
            },
            Math.max(0, 1000 * (at - c.currentTime)),
          )
          timers.add(id)
        }
        i++
        at += step
      }
    }
    schedule()
    const timer = setInterval(schedule, 25)
    return () => {
      clearInterval(timer)
      timers.forEach((id) => clearTimeout(id))
      nodes.forEach((n) => n.stop())
    }
  }, [run, bpm, size, division, accents, volume, style])
  return (
    <main className="narrow">
      <h1>Метроном</h1>
      <section className="sheet metro">
        <div className="beats">
          {Array.from({ length: size }, (_, i) => (
            <button
              key={i}
              className={i === beat ? 'lit' : ''}
              aria-pressed={accents.includes(i)}
              onClick={() =>
                accent(accents.includes(i) ? accents.filter((v) => v !== i) : [...accents, i])
              }
            >
              {i + 1}
            </button>
          ))}
        </div>
        <p>Нажмите на долю, чтобы изменить акцент</p>
        <Step value={bpm} min={30} max={240} set={set} label="темп" />
        <small>ударов в минуту</small>
        <input
          aria-label="Темп"
          type="range"
          min="30"
          max="240"
          value={bpm}
          onChange={(e) => set(+e.target.value)}
        />
        <div className="bar">
          <button
            className="accent"
            onClick={() => {
              audio()
              play(!run)
            }}
          >
            {run ? <Pause /> : <Play />}
            {run ? 'Пауза' : 'Старт'}
          </button>
          <button className="secondary" onClick={tap}>
            <Hand />
            Задать ритм
          </button>
        </div>
        <label className="line">
          Размер
          <select
            value={meter}
            onChange={(e) => {
              time(e.target.value)
              accent([0])
            }}
          >
            {['2/4', '3/4', '4/4', '5/4', '6/8', '7/8', '9/8', '12/8'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label className="line">
          Деление доли
          <select value={division} onChange={(e) => divide(+e.target.value)}>
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>
                {['', 'Целая доля', 'Пополам', 'Триоли', 'Четверти доли'][n]}
              </option>
            ))}
          </select>
        </label>
        <label className="line">
          Ритм
          <select value={style} onChange={(e) => choose(e.target.value)}>
            {['Щелчок', 'Пульс', 'Рок'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label className="line">
          Громкость
          <input
            type="range"
            value={volume}
            min="0"
            max="100"
            onChange={(e) => change(+e.target.value)}
          />
        </label>
      </section>
    </main>
  )
}
