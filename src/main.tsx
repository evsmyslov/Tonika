import { lazy, Suspense, useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  AudioLines,
  BookOpen,
  GraduationCap,
  Music2,
  Settings2,
  CircleHelp,
  Settings as Gear,
} from 'lucide-react'
import '@fontsource-variable/manrope'
import { Settings, Modal, defaults, useStore } from './common'
import { silence } from './audio'
import Tuner from './Tuner'
import './style.css'

const Metronome = lazy(() => import('./Metronome'))
const Chords = lazy(() => import('./Chords'))
const Practice = lazy(() => import('./Practice'))
const Songs = lazy(() => import('./Songs'))
function MetroIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3H9L4 21h15l-2-8M11 17l8-13M15 6l4 2M8 17h7" />
    </svg>
  )
}
const nav = [
  ['Тюнер', AudioLines, Tuner],
  ['Метроном', MetroIcon, Metronome],
  ['Аккорды', BookOpen, Chords],
  ['Практика', GraduationCap, Practice],
  ['Песни', Music2, Songs],
] as const
function App() {
  const [page, go] = useState(0)
  const [panel, show] = useState('')
  const [prefs, save] = useStore('settings', defaults)
  const cfg = { ...defaults, ...prefs }
  const props = { cfg, change: (patch: Partial<typeof cfg>) => save({ ...cfg, ...patch }) }
  const Screen = nav[page][2]
  useEffect(() => {
    const onFull = () => show('storage')
    window.addEventListener('storage-full', onFull)
    return () => window.removeEventListener('storage-full', onFull)
  }, [])
  useEffect(() => {
    if (!cfg.wake || !navigator.wakeLock) return
    let wake: WakeLockSentinel | undefined,
      alive = true
    const hold = async () => {
      if (!document.hidden)
        try {
          const next = await navigator.wakeLock.request('screen')
          if (alive) wake = next
          else void next.release()
        } catch {
          show('wake')
        }
    }
    void hold()
    document.addEventListener('visibilitychange', hold)
    return () => {
      alive = false
      void wake?.release()
      document.removeEventListener('visibilitychange', hold)
    }
  }, [cfg.wake])
  useEffect(() => {
    document.title = 'Tonika — ' + nav[page][0]
    window.scrollTo(0, 0)
    return silence
  }, [page])
  return (
    <>
      <header className="top">
        <div className="top-inner">
          <button className="brand" onClick={() => go(0)}>
            <svg width="36" height="38" viewBox="0 0 36 38">
              <path
                stroke="currentColor"
                strokeWidth="4.5"
                strokeLinecap="round"
                d="M3 16v6M10.5 10v18M18 4v30M25.5 9v20M33 15v8"
              />
            </svg>
            Tonika
          </button>
          <nav>
            {nav.map(([title, Icon], i) => (
              <button aria-current={page === i ? 'page' : undefined} key={title} onClick={() => go(i)}>
                <Icon />
                {title}
              </button>
            ))}
          </nav>
          <div className="tools">
            <button className="icon" aria-label="Справка" title="Справка" onClick={() => show('help')}>
              <CircleHelp />
            </button>
            <button
              className="icon"
              title="Настройки"
              aria-label="Настройки"
              onClick={() => show('settings')}
            >
              <Gear />
            </button>
          </div>
        </div>
      </header>
      <Suspense fallback={<main>Загрузка…</main>}>
        <Screen {...props} />
      </Suspense>
      {panel && (
        <Modal
          title={
            panel === 'settings'
              ? 'Настройки'
              : panel === 'help'
                ? 'Как пользоваться Tonika'
                : 'Уведомление'
          }
          close={() => show('')}
        >
          {panel === 'settings' ? (
            <Settings {...props} />
          ) : panel === 'help' ? (
            <>
              <h3>1. Выберите инструмент и строй</h3>
              <p>
                Для обычной гитары оставьте E A D G B E. Струны пронумерованы от тонкой к толстой. Для
                нестандартных строев проверьте, рассчитаны ли струны на нужное натяжение.
              </p>
              <h3>2. Включите микрофон</h3>
              <p>
                Разрешите доступ к аудиовходу и сыграйте одну открытую струну. Приглушите остальные.
                Стрелка слева означает, что звук ниже цели, справа — выше. Один полутон равен 100 центам.
                Зелёная отметка появится, когда высота стабилизируется.
              </p>
              <h3>3. Сравните на слух</h3>
              <p>
                Кнопка на грифе проигрывает ноту и фиксирует выбор струны. Это удобно при замене струн и
                для одинаковых нот. Чтобы вернуться в автоматический режим, включите автоопределение
                внизу.
              </p>
              <h3>Хроматический тюнер</h3>
              <p>
                Определяет ближайшую ноту независимо от строя. Для сравнения выберите октаву и ноту. Пока
                микрофон выключен, на шкале отображается эталонная частота.
              </p>
              <button className="secondary wide" onClick={() => show('settings')}>
                <Settings2 />
                Настроить аудиовход и точность
              </button>
            </>
          ) : (
            <p>
              {panel === 'wake'
                ? 'Устройство не разрешило держать экран включённым.'
                : 'Браузер не сохранил последние изменения. Проверьте свободное место и разрешение на локальное хранилище.'}
            </p>
          )}
        </Modal>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
