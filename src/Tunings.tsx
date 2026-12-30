import { useState } from 'react'
import { Check, Heart, Plus, Search, Trash2, Pencil, Volume2 } from 'lucide-react'
import { catalog, guitar, highTuning, instruments, matches, type Tuning } from './catalog'
import { hz, label, note, clamp } from './music'
import { Modal, Step, toggle, type Config } from './common'
import { pluck } from './audio'

type Selection = { cfg: Config; current: Tuning; select: (t: Tuning) => void; close: () => void }
type LibraryProps = Selection & {
  custom: Tuning[]
  save: (c: Tuning[]) => void
  favorites: string[]
  star: (v: string[]) => void
  screen: string
}
export function Library({
  cfg,
  current,
  select,
  close,
  custom,
  save,
  favorites,
  star,
  screen,
}: LibraryProps) {
  const [instrument, choose] = useState(current.instrument)
  const [panel, setPanel] = useState(screen)
  const [filter, setFilter] = useState('Все')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Tuning>()
  const [remove, setRemove] = useState('')
  const available = [...custom, ...catalog].filter((t) => t.instrument === instrument)
  const rows = available.filter(
    (t) =>
      matches(t, query, cfg.naming) &&
      (filter === 'Все' || (filter === 'Любимые' ? favorites.includes(t.id) : t.group === filter)),
  )
  function saveNew(t: Tuning) {
    save([t, ...custom.filter((c) => c.id !== t.id)])
    select(t)
  }
  function del(id: string) {
    save(custom.filter((t) => t.id !== id))
    star(favorites.filter((i) => i !== id))
    if (id === current.id) select(catalog.find((t) => t.instrument === instrument)!)
    setRemove('')
  }
  if (panel === 'edit')
    return (
      <Editor
        cfg={cfg}
        current={editing ?? (instrument === current.instrument ? current : available[0])}
        edit={!!editing}
        select={saveNew}
        close={() => setPanel('tunings')}
      />
    )
  if (panel === 'instruments')
    return (
      <Modal title="Инструмент" close={close}>
        <div className="instruments">
          {instruments.map((i) => (
            <button
              key={i}
              aria-pressed={i === instrument}
              onClick={() => {
                choose(i)
                setPanel('tunings')
                setFilter('Все')
                setQuery('')
              }}
            >
              {i}
              {i === instrument && <Check />}
            </button>
          ))}
        </div>
      </Modal>
    )
  return (
    <Modal title="Выбор строя" close={close}>
      <div className="bar">
        <button className="secondary" onClick={() => setPanel('instruments')}>
          {instrument}
        </button>
        <button
          className="accent"
          onClick={() => {
            setEditing(undefined)
            setPanel('edit')
          }}
        >
          <Plus />
          Свой строй
        </button>
      </div>
      <label className="search">
        <Search />
        <input
          type="search"
          placeholder="Строй или ноты · DADGAD"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="chips">
        {['Все', 'Любимые', ...new Set(available.map((t) => t.group))].map((g) => (
          <button key={g} aria-pressed={g === filter} onClick={() => setFilter(g)}>
            {g}
          </button>
        ))}
      </div>
      <p>
        {rows.length} из {available.length} · Ноты от последней струны к первой
      </p>
      <div className="rows">
        {rows.map((t) => (
          <div className="row" key={t.id}>
            <button className="row-main" onClick={() => select(t)} aria-pressed={t.id === current.id}>
              <b>{t.name}</b>
              <small>{t.strings.map((n) => label(n, cfg.naming)).join('  ')}</small>
              {highTuning(t) && (
                <small className="error">Повышение более чем на тон · проверьте калибр струн</small>
              )}
            </button>
            {t.group === 'Мои' && (
              <>
                <button
                  className="icon"
                  aria-label="Изменить"
                  onClick={() => {
                    setEditing(t)
                    setPanel('edit')
                  }}
                >
                  <Pencil />
                </button>
                <button
                  className={remove === t.id ? 'danger' : 'icon'}
                  aria-label="Удалить"
                  onClick={() => (remove === t.id ? del(t.id) : setRemove(t.id))}
                >
                  {remove === t.id ? 'Удалить?' : <Trash2 />}
                </button>
              </>
            )}
            <button
              aria-label={'Любимый строй ' + t.name}
              className="icon"
              aria-pressed={favorites.includes(t.id)}
              onClick={() => star(toggle(favorites, t.id))}
            >
              <Heart fill={favorites.includes(t.id) ? 'currentColor' : 'none'} />
            </button>
          </div>
        ))}
      </div>
      {!rows.length && <p>Таких строев пока нет. Можно добавить свой.</p>}
    </Modal>
  )
}

function Editor({ current, cfg, select, close, edit }: Selection & { edit: boolean }) {
  const [name, setName] = useState(edit ? current.name : '')
  const [strings, setStrings] = useState(current.strings)
  const [cents, adjust] = useState(current.offsets ?? current.strings.map(() => 0))
  const [fine, tune] = useState(!!current.offsets?.some(Boolean))
  function resize(n: number) {
    const more = n > strings.length
    setStrings(more ? [clamp(strings[0] - 5, 17, 109), ...strings] : strings.slice(1))
    adjust(more ? [0, ...cents] : cents.slice(1))
  }
  const [offset, setOffset] = useState(0)
  const change = (i: number, n: number) => setStrings(strings.map((v, j) => (i === j ? n : v)))
  function transpose(n: number) {
    const next = strings.map((v) => v + (n - offset))
    if (next.every((v) => v >= 17 && v <= 109)) {
      setStrings(next)
      setOffset(n)
    }
  }
  return (
    <Modal title={edit ? 'Изменить строй' : 'Свой строй'} close={close}>
      <label className="stack">
        Название
        <input
          maxLength={45}
          placeholder="Мой строй"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <div className="line">
        Струны
        <Step label="число струн" value={strings.length} min={1} max={18} set={resize} />
      </div>
      <div className="line">
        Сдвиг в полутонах
        <Step
          label="сдвиг"
          value={offset}
          min={Math.max(-24, offset + 17 - Math.min(...strings))}
          max={Math.min(24, offset + 109 - Math.max(...strings))}
          set={transpose}
        />
      </div>
      <p>
        Первая струна внизу. Перед сильным изменением высоты проверьте допустимое натяжение и калибр
        струн.
      </p>
      <button className="switch" role="switch" aria-checked={fine} onClick={() => tune(!fine)}>
        Сдвиг в центах (±50)
        <span />
      </button>
      {strings.map((v, i) => (
        <div key={strings.length - i} className="line">
          <span>№ {strings.length - i}</span>
          <select
            aria-label={'Струна ' + (strings.length - i)}
            value={v}
            onChange={(e) => change(i, +e.target.value)}
          >
            {Array.from({ length: 93 }, (_, j) => j + 17).map((n) => (
              <option key={n} value={n}>
                {label(n, cfg.naming)}
              </option>
            ))}
          </select>
          {fine && (
            <input
              className="cents"
              aria-label={'Центы ' + (strings.length - i)}
              type="number"
              min={-50}
              max={50}
              defaultValue={cents[i] || ''}
              onBlur={(e) => {
                e.target.value = String(cents[i])
              }}
              placeholder="0"
              onChange={(e) =>
                adjust(cents.map((a, j) => (i === j ? clamp(Math.round(+e.target.value), -50, 50) : a)))
              }
            />
          )}
          <small>{hz(v + (fine ? cents[i] / 100 : 0), cfg.a4).toFixed(2)} Гц</small>
          <button
            className="icon"
            aria-label={'Прослушать ' + note(v)}
            onClick={() => pluck([v + (fine ? cents[i] / 100 : 0)], cfg.a4)}
          >
            <Volume2 />
          </button>
        </div>
      ))}
      <button
        className="accent wide"
        disabled={!name.trim()}
        onClick={() =>
          select({
            id: edit ? current.id : crypto.randomUUID(),
            instrument: current.instrument || guitar,
            name: name.trim(),
            strings,
            offsets: fine ? cents : undefined,
            group: 'Мои',
          })
        }
      >
        Сохранить и выбрать
      </button>
    </Modal>
  )
}
