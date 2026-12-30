import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, RotateCcw } from 'lucide-react'
import { Modal, type Config } from './common'
import { label, midi, signed } from './music'
import type { useInput } from './audio'

type Props = {
  input: ReturnType<typeof useInput>
  cfg: Config
  strings: number[]
  start: number
  close: () => void
}
export default function Intonation({ input, cfg, strings, start, close }: Props) {
  const [i, choose] = useState(start)
  const [open, saveOpen] = useState(0)
  const [fretted, saveFretted] = useState(0)
  const frequency = input.frame.frequency
  const expected = strings[i] + (open ? 12 : 0)
  const match = frequency && Math.abs(midi(frequency, cfg.a4) - expected) < 1
  const window = useRef<number[]>([])
  const [stable, setStable] = useState(0)
  // Ignore the attack and any partial frames from the previous pitch.
  useEffect(() => {
    if (!match || !frequency) {
      window.current = []
      setStable(0)
      return
    }
    const samples = (window.current = [...window.current.slice(-6), frequency])
    const recent = samples.slice(-5).sort((a, b) => a - b)
    const steady = samples.length === 7 && 1200 * Math.log2(recent[4] / recent[0]) <= 3
    setStable(steady ? recent[2] : 0)
  }, [input.frame, frequency, match, expected])
  const delta = 1200 * Math.log2(fretted / (2 * open))
  const reset = () => {
    saveOpen(0)
    saveFretted(0)
  }
  const off = input.state === 'off'
  return (
    <Modal title="Проверка мензуры" close={close}>
      <p>
        Сравните открытую струну и ту же струну на 12-м ладу. Снимите каподастр. Играйте с одинаковой
        силой и не подтягивайте струну вбок.
      </p>
      <label className="line">
        Струна
        <select
          value={i}
          onChange={(e) => {
            choose(+e.target.value)
            reset()
          }}
        >
          {strings.map((n, j) => (
            <option key={j} value={j}>
              № {strings.length - j} · {label(n, cfg.naming)}
            </option>
          ))}
        </select>
      </label>
      <div className="line">
        Открытая<b>{open ? open.toFixed(2) + ' Гц' : '—'}</b>
      </div>
      <div className="line">
        12-й лад<b>{fretted ? fretted.toFixed(2) + ' Гц' : '—'}</b>
      </div>
      {fretted ? (
        <>
          <h3>{signed(+delta.toFixed(1))} ц.</h3>
          <p>
            {Math.abs(delta) <= cfg.precision
              ? 'Октава в пределах допуска.'
              : 'На 12-м ладу звук ' +
                (delta > 0 ? 'выше' : 'ниже') +
                ' чистой октавы. Повторите замер, чтобы исключить влияние силы нажатия.'}
          </p>
          <button className="secondary wide" onClick={reset}>
            <RotateCcw />
            Новый замер
          </button>
        </>
      ) : (
        <>
          <p>
            Сыграйте {open ? 'ноту на 12-м ладу' : 'открытую струну'} · {label(expected, cfg.naming)}.
            Сохраните показание, когда оно стабилизируется.
          </p>
          {input.state === 'live' && (
            <button
              className="accent wide"
              disabled={!match || !stable}
              onClick={() => {
                if (match && stable) (open ? saveFretted : saveOpen)(stable)
              }}
            >
              {match ? (stable ? 'Зафиксировать' : 'Измеряю') : 'Ожидание ноты'}{' '}
              {frequency ? (stable || frequency).toFixed(2) + ' Гц' : ''}
            </button>
          )}
        </>
      )}
      <p className="error">{input.error}</p>
      <button className="secondary wide" onClick={input.toggle}>
        {off ? <Mic /> : <MicOff />}
        {off ? 'Включить микрофон' : input.state === 'pending' ? 'Отменить' : 'Выключить микрофон'}
      </button>
    </Modal>
  )
}
