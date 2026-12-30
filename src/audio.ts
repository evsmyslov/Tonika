import { useEffect, useRef, useState } from 'react'
import { chroma, tracker } from './detection'
import { hz } from './music'
let context: AudioContext | undefined
let mutedUntil = 0
let previous: GainNode | undefined
export function audio() {
  context ??= new AudioContext()
  if (context.state !== 'running') void context.resume()
  return context
}
export function clickTone(
  c: AudioContext,
  at: number,
  frequency: number,
  volume = 0.18,
  duration = 0.055,
) {
  const osc = c.createOscillator(),
    gain = c.createGain()
  osc.frequency.value = frequency
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.002)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
  osc.connect(gain).connect(c.destination)
  osc.start(at)
  osc.stop(at + duration + 0.01)
  return osc
}
export function silence() {
  if (previous && context) {
    previous.gain.cancelScheduledValues(context.currentTime)
    previous.gain.setTargetAtTime(0, context.currentTime, 0.01)
    previous = undefined
  }
}
export function pluck(pitches: number[], a4 = 440, spread = 0.038, duration = 1.65) {
  const c = audio(),
    now = c.currentTime
  silence()
  const bus = (previous = c.createGain())
  bus.gain.value = 0.25 / Math.sqrt(pitches.length)
  bus.connect(c.destination)
  mutedUntil = performance.now() + 1000 * (duration + spread * (pitches.length - 1) + 0.16)
  pitches.forEach((n, i) => {
    const at = now + spread * i
    ;[1, 0.43, 0.22, 0.1, 0.05].forEach((amplitude, h) => {
      const osc = c.createOscillator(),
        gain = c.createGain()
      osc.frequency.value = hz(n, a4) * (h + 1)
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(amplitude, at + 0.007)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + duration / (1 + h * 0.32))
      osc.connect(gain).connect(bus)
      osc.start(at)
      osc.stop(at + duration)
    })
  })
}
export function chime() {
  const c = audio()
  mutedUntil = performance.now() + 420
  clickTone(c, c.currentTime, 1175, 0.055, 0.23)
}
export type Frame = { frequency: number | null; level: number; power: number[] }
const empty: Frame = { frequency: null, level: 0, power: [] }
export function useInput(device: string, gate: number, a4: number, poly = false) {
  const [state, setState] = useState<'off' | 'pending' | 'live'>('off')
  const [error, setError] = useState('')
  const [frame, setFrame] = useState(empty)
  const dispose = useRef<() => void>(() => {})
  const settings = useRef({ gate, a4 })
  useEffect(() => {
    settings.current = { gate, a4 }
  }, [gate, a4])
  const token = useRef(0)
  function stop() {
    token.current++
    dispose.current()
    dispose.current = () => {}
    setState('off')
    setFrame(empty)
    setError('')
  }
  async function start() {
    stop()
    const current = token.current
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
      setError('Для микрофона откройте приложение по HTTPS или на localhost в современном браузере.')
      return
    }
    setState('pending')
    try {
      const c = audio()
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: device ? { exact: device } : undefined,
          autoGainControl: false,
          echoCancellation: false,
          noiseSuppression: false,
          channelCount: 1,
        },
      })
      const release = () => stream.getTracks().forEach((t) => t.stop())
      if (token.current !== current) {
        release()
        return
      }
      dispose.current = release
      await c.resume()
      if (token.current !== current) return
      const src = c.createMediaStreamSource(stream)
      const filter = c.createBiquadFilter()
      filter.type = 'highpass'
      filter.frequency.value = 18
      const input = c.createAnalyser()
      input.fftSize = c.sampleRate > 65000 ? 16384 : 8192
      input.smoothingTimeConstant = 0.22
      src.connect(filter).connect(input)
      const data = new Float32Array(input.fftSize)
      const bins = new Float32Array(input.frequencyBinCount)
      const detect = tracker(data.length, c.sampleRate, -78)
      let last = 0,
        id = 0
      function tick(t: number) {
        if (current !== token.current) return
        id = requestAnimationFrame(tick)
        if (t - last < 40) return
        last = t
        if (t < mutedUntil) {
          setFrame(empty)
          return
        }
        input.getFloatTimeDomainData(data)
        let rms = 0
        for (let i = data.length - 1024; i < data.length; i++) rms += data[i] ** 2
        rms = Math.sqrt(rms / 1024)
        const active = rms > 10 ** (settings.current.gate / 20)
        if (poly && active) input.getFloatFrequencyData(bins)
        setFrame({
          level: rms,
          frequency: !poly && active ? detect(data) : null,
          power: poly && active ? chroma(bins, c.sampleRate / data.length, settings.current.a4) : [],
        })
      }
      stream.getAudioTracks()[0].onended = () => {
        if (current === token.current) {
          stop()
          setError('Аудиовход отключён. Выберите другое устройство в настройках.')
        }
      }
      dispose.current = () => {
        cancelAnimationFrame(id)
        src.disconnect()
        filter.disconnect()
        input.disconnect()
        release()
      }
      setState('live')
      id = requestAnimationFrame(tick)
    } catch (e) {
      if (current !== token.current) return
      stop()
      const name = e instanceof Error ? e.name : ''
      setError(
        name === 'NotAllowedError'
          ? location.hostname === 'appassets.androidplatform.net'
            ? 'Доступ к микрофону закрыт. В настройках Android выберите «Приложения» → Tonika → «Разрешения» → «Микрофон».'
            : 'Доступ к микрофону закрыт. Разрешите его в настройках сайта и попробуйте снова.'
          : ['NotFoundError', 'OverconstrainedError'].includes(name)
            ? 'Аудиовход не найден. Проверьте устройство в настройках.'
            : 'Не удалось открыть микрофон. Проверьте, не занят ли он другим приложением.',
      )
    }
  }
  useEffect(() => {
    const leave = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', leave)
    return () => {
      token.current++
      dispose.current()
      document.removeEventListener('visibilitychange', leave)
    }
  }, [])
  useEffect(() => {
    if (state !== 'off') void start()
  }, [device])
  return { state, error, frame, start, stop, toggle: state === 'off' ? start : stop }
}
