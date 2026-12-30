import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Minus, Plus, X } from 'lucide-react'
import { clamp, type Naming } from './music'
export const defaults = {
  a4: 440,
  gate: -54,
  device: '',
  left: false,
  naming: 'sharp' as Naming,
  precision: 3,
  chime: false,
  layout: 'head',
  wake: false,
}
export type Config = typeof defaults
export type Props = { cfg: Config; change: (patch: Partial<Config>) => void }
export function useStore<T>(key: string, initial: T) {
  const id = 'tonika.v1.' + key
  const [data, set] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(id)
      return saved ? (JSON.parse(saved) as T) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(id, JSON.stringify(data))
    } catch {
      window.dispatchEvent(new Event('storage-full'))
    }
  }, [data, id])
  return [data, set] as const
}
export const toggle = <T,>(array: T[], v: T) =>
  array.includes(v) ? array.filter((x) => x !== v) : [...array, v]
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section>
        <header>
          <h2>{title}</h2>
          <button aria-label="Закрыть" className="icon" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  )
}
export function Switch({ label, on, action }: { label: string; on: boolean; action: () => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={action} className="switch">
      {label}
      <span />
    </button>
  )
}
export function Step({
  value,
  set,
  min,
  max,
  unit = '',
  label,
}: {
  value: number
  set: (n: number) => void
  min: number
  max: number
  unit?: string
  label: string
}) {
  return (
    <div className="step">
      <button
        className="icon"
        disabled={value <= min}
        aria-label={'Уменьшить ' + label}
        onClick={() => set(clamp(value - 1, min, max))}
      >
        <Minus />
      </button>
      <b>
        {value}
        {unit}
      </b>
      <button
        className="icon"
        disabled={value >= max}
        aria-label={'Увеличить ' + label}
        onClick={() => set(clamp(value + 1, min, max))}
      >
        <Plus />
      </button>
    </div>
  )
}
export function Options<T extends string>({
  items,
  value,
  set,
}: {
  items: readonly T[]
  value: T
  set: (v: T) => void
}) {
  return (
    <div className="options">
      {items.map((i) => (
        <button key={i} aria-pressed={i === value} onClick={() => set(i)}>
          {i}
        </button>
      ))}
    </div>
  )
}
export function A4({ cfg, change }: Props) {
  return (
    <div className="line">
      Камертон A4
      <Step label="частоту" value={cfg.a4} set={(a4) => change({ a4 })} min={400} max={480} unit=" Гц" />
    </div>
  )
}
export function Settings({ cfg, change }: Props) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  useEffect(() => {
    const update = () => {
      navigator.mediaDevices
        ?.enumerateDevices()
        .then((d) => setDevices(d.filter((x) => x.kind === 'audioinput' && x.deviceId)))
        .catch(() => {})
    }
    update()
    navigator.mediaDevices?.addEventListener('devicechange', update)
    return () => navigator.mediaDevices?.removeEventListener('devicechange', update)
  }, [])
  return (
    <>
      <A4 cfg={cfg} change={change} />
      <label className="line">
        Обозначение нот
        <select value={cfg.naming} onChange={(e) => change({ naming: e.target.value as Naming })}>
          <option value="sharp">C D E · ♯</option>
          <option value="flat">C D E · ♭</option>
          <option value="ru">До Ре Ми</option>
        </select>
      </label>
      <label className="line">
        Допуск
        <select value={cfg.precision} onChange={(e) => change({ precision: +e.target.value })}>
          {[1, 2, 3, 5, 10].map((i) => (
            <option key={i} value={i}>
              ± {i} ц.
            </option>
          ))}
        </select>
      </label>
      <label className="line">
        Вид струн
        <select value={cfg.layout} onChange={(e) => change({ layout: e.target.value })}>
          <option value="head">Гриф 3 + 3</option>
          <option value="row">В ряд</option>
        </select>
      </label>
      <Switch label="Для левшей" on={cfg.left} action={() => change({ left: !cfg.left })} />
      <Switch
        label="Звук при точной настройке"
        on={cfg.chime}
        action={() => change({ chime: !cfg.chime })}
      />
      {'wakeLock' in navigator && (
        <Switch label="Не гасить экран" on={cfg.wake} action={() => change({ wake: !cfg.wake })} />
      )}
      <label className="stack">
        Аудиовход
        <select value={cfg.device} onChange={(e) => change({ device: e.target.value })}>
          <option value="">Системный микрофон</option>
          {devices.map((d, i) => (
            <option key={d.deviceId} value={d.deviceId}>
              {d.label || 'Вход ' + (i + 1)}
            </option>
          ))}
        </select>
      </label>
      <p>
        Список устройств появится после разрешения доступа к микрофону. Обработка звука идёт на этом
        устройстве.
      </p>
      <label className="stack">
        Порог шума · {cfg.gate} дБ
        <input
          type="range"
          min="-72"
          max="-30"
          value={cfg.gate}
          onChange={(e) => change({ gate: +e.target.value })}
        />
      </label>
      <button className="secondary wide" onClick={() => change(defaults)}>
        Вернуть стандартные настройки
      </button>
    </>
  )
}
