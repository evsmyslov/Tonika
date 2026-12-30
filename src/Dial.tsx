import { clamp, note, octave, type Naming } from './music'

const polar = (radius: number, degrees: number) => {
  const angle = (degrees * Math.PI) / 180
  return [260 + radius * Math.sin(angle), 266 - radius * Math.cos(angle)]
}
const ticks = Array.from({ length: 101 }, (_, i) => {
  const n = i - 50,
    deg = n * 1.54,
    main = n % 10 === 0,
    mid = n % 5 === 0
  const [x1, y1] = polar(218, deg)
  const [x2, y2] = polar(main ? 192 : mid ? 197 : 205, deg)
  const [x, y] = polar(243, deg)
  return (
    <g key={n} fill={n === 0 ? 'var(--signal)' : 'currentColor'}>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={Math.abs(n) <= 3 ? 'var(--signal)' : main ? '#bfc0c4' : mid ? '#929399' : '#66666e'}
        strokeWidth={main ? 2.6 : 1.7}
        strokeLinecap="round"
      />
      {main && (
        <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="14" fontWeight="650">
          {n === 0 ? '0' : (n < 0 ? '−' : '+') + Math.abs(n)}
        </text>
      )}
    </g>
  )
})
export function Dial({
  target,
  cents,
  freq,
  naming,
  level,
  live,
  playing,
}: {
  target: number
  cents: number | null
  freq: number
  naming: Naming
  level: number
  live: boolean
  playing: boolean
}) {
  const name = note(target, naming)
  const power = live ? Math.min(0.5 + level * 14, 1.4) : playing ? 1 : 0.56
  return (
    <div className="meter">
      <svg viewBox="0 0 520 300" aria-hidden="true">
        <defs>
          <linearGradient id="inner">
            <stop stopColor="currentColor" stopOpacity=".04" />
            <stop offset=".5" stopColor="currentColor" stopOpacity=".23" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".04" />
          </linearGradient>
        </defs>
        <path d="M81 225 A184 184 0 0 1 439 225" fill="none" stroke="url(#inner)" strokeWidth="1.3" />
        {ticks}
        <g
          className="needle"
          style={{ transform: 'rotate(' + clamp((cents ?? 0) * 1.54, -77, 77) + 'deg)' }}
        >
          <path d="M260 42 L264 129 L256 129Z" fill="var(--signal)" />
          <circle cx="260" cy="129" r="5" fill="var(--signal)" />
        </g>
      </svg>
      <div className={'pitch' + (name.length >= 3 ? ' long' : '')}>
        {name}
        <sub>{octave(target)}</sub>
      </div>
      <div className="frequency">
        {freq.toFixed(2)} <span>Гц</span>
      </div>
      <div
        className={'wave' + (playing || (live && level > 0.003) ? ' animate' : '')}
        aria-hidden="true"
      >
        {Array.from({ length: 81 }, (_, i) => {
          const a = i - 40
          const v = Math.cos(a * 0.43) ** 2 * 0.72 + 0.25
          const size = (5 + 40 * Math.exp((-a * a) / 380) * v + 6 * Math.sin(a * 7) ** 2) * power
          return (
            <i
              key={i}
              style={{
                height: size + '%',
                animationDelay: (i % 8) * -0.17 + 's',
                opacity: 1 - Math.abs(a) / 46,
              }}
            />
          )
        })}
      </div>
    </div>
  )
}
