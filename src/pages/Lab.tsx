import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, LinkSimple, Play, Stop } from '@phosphor-icons/react'
import { DEFAULT_PARAMS, engine, FULL_ROUTING, type VoiceParams } from '../audio/engine'
import { Knob } from '../components/Knob'
import { PageHead } from '../components/PageHead'
import { LevelRuler } from '../components/LevelRuler'
import { useReducedMotion } from '../state/hooks'
import '../styles/lab.css'

const PRESETS: { id: string; name: string; params: Partial<VoiceParams> }[] = [
  { id: 'first-light', name: 'First light', params: {} },
  {
    id: 'tidal',
    name: 'Tidal',
    params: { wave: 'triangle', sub: 0.6, cutoff: 0.3, res: 0.2, envAmt: 0.7, attack: 0.45, decay: 0.7, time: 0.62, repeats: 0.66, mix: 0.5, tempo: 84, steps: [0, 0, 4, 2, 5, 4, 2, 1], gates: [true, false, true, false, true, false, false, true] },
  },
  {
    id: 'rigging',
    name: 'Rigging',
    params: { wave: 'square', sub: 0.15, cutoff: 0.22, res: 0.78, envAmt: 0.85, attack: 0, decay: 0.16, time: 0.2, repeats: 0.3, mix: 0.18, tempo: 138, steps: [0, 5, 0, 7, 3, 5, 9, 2], gates: [true, true, true, true, true, true, true, true] },
  },
]

const KEYS = [
  { k: 'a', semi: 0, label: 'A' },
  { k: 'w', semi: 1, label: 'W', black: true },
  { k: 's', semi: 2, label: 'S' },
  { k: 'd', semi: 3, label: 'D' },
  { k: 'r', semi: 4, label: 'R', black: true },
  { k: 'f', semi: 5, label: 'F' },
  { k: 't', semi: 6, label: 'T', black: true },
  { k: 'g', semi: 7, label: 'G' },
  { k: 'h', semi: 8, label: 'H' },
  { k: 'u', semi: 9, label: 'U', black: true },
  { k: 'j', semi: 10, label: 'J' },
  { k: 'i', semi: 11, label: 'I', black: true },
  { k: 'k', semi: 12, label: 'K' },
]
const NOTE_NAMES = ['A', 'A♯', 'B', 'C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯']

const encode = (p: VoiceParams) => btoa(JSON.stringify(p)).replace(/=+$/, '')
function decode(hash: string): Partial<VoiceParams> | null {
  try {
    const m = hash.match(/p=([A-Za-z0-9+/]+)/)
    if (!m) return null
    const raw = JSON.parse(atob(m[1])) as Partial<VoiceParams>
    const out: Partial<VoiceParams> = {}
    for (const key of Object.keys(DEFAULT_PARAMS) as (keyof VoiceParams)[]) {
      if (raw[key] !== undefined && typeof raw[key] === typeof DEFAULT_PARAMS[key]) (out as Record<string, unknown>)[key] = raw[key]
    }
    return out
  } catch {
    return null
  }
}

const pct = (v: number) => `${Math.round(v * 100)}`
const ms = (lo: number, hi: number) => (v: number) => {
  const s = lo * Math.pow(hi / lo, v)
  return s >= 1 ? `${s.toFixed(2)} s` : `${Math.round(s * 1000)} ms`
}
const hz = (v: number) => {
  const f = 60 * Math.pow(12000 / 60, v)
  return f >= 1000 ? `${(f / 1000).toFixed(1)} kHz` : `${Math.round(f)} Hz`
}

export default function Lab() {
  const [params, setParams] = useState<VoiceParams>(() => ({ ...DEFAULT_PARAMS, ...(decode(location.hash) ?? {}) }))
  const [playing, setPlaying] = useState(false)
  const [step, setStep] = useState(-1)
  const [octave, setOctave] = useState(1)
  const [held, setHeld] = useState<Set<number>>(new Set())
  const [copied, setCopied] = useState<'idle' | 'ok' | 'fail'>('idle')
  const [preset, setPreset] = useState<string | null>(() => (location.hash ? null : 'first-light'))

  useEffect(() => {
    engine.setParams(params)
  }, [params])

  useEffect(() => {
    engine.setRouting({ ...FULL_ROUTING, out: true })
    const off = engine.onStep(setStep)
    return () => {
      off()
      engine.stop()
    }
  }, [])

  const set = useCallback(<K extends keyof VoiceParams>(k: K, v: VoiceParams[K]) => {
    setPreset(null)
    setParams((p) => ({ ...p, [k]: v }))
  }, [])

  const toggle = async () => {
    await engine.ensure()
    engine.setRouting({ ...FULL_ROUTING, out: true })
    if (engine.running) {
      engine.stop()
      setPlaying(false)
    } else {
      engine.start()
      setPlaying(true)
    }
  }

  const play = useCallback(
    async (semi: number) => {
      await engine.ensure()
      engine.setRouting({ ...FULL_ROUTING, out: true })
      engine.note(semi + (octave - 1) * 12)
    },
    [octave],
  )

  // computer keyboard: notes, space for transport, z / x for octave
  useEffect(() => {
    const isField = (t: EventTarget | null) => t instanceof HTMLElement && (t.matches('input, select, textarea, [role="slider"]') || t.isContentEditable)
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isField(e.target)) return
      const key = KEYS.find((k) => k.k === e.key.toLowerCase())
      if (key) {
        e.preventDefault()
        if (e.repeat) return
        play(key.semi)
        setHeld((h) => new Set(h).add(key.semi))
      } else if (e.key === 'z') setOctave((o) => Math.max(0, o - 1))
      else if (e.key === 'x') setOctave((o) => Math.min(2, o + 1))
      else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        toggle()
      }
    }
    const up = (e: KeyboardEvent) => {
      const key = KEYS.find((k) => k.k === e.key.toLowerCase())
      if (key)
        setHeld((h) => {
          const n = new Set(h)
          n.delete(key.semi)
          return n
        })
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play])

  const loadPreset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id)!
    setPreset(id)
    setParams({ ...DEFAULT_PARAMS, ...p.params })
    history.replaceState(null, '', location.pathname)
  }

  const share = async () => {
    const url = `${location.origin}${location.pathname}#p=${encode(params)}`
    history.replaceState(null, '', url)
    try {
      await navigator.clipboard.writeText(url)
      setCopied('ok')
    } catch {
      setCopied('fail')
    }
    window.setTimeout(() => setCopied('idle'), 2400)
  }

  return (
    <div className="lab page-enter">
      <PageHead
        title="Patch lab"
        lede="One full Halyard voice, already patched. Play it from your keyboard, shape it with the knobs, then share the patch as a link."
        fields={[
          ['Sheet', 'Patch lab'],
          ['Patch', PRESETS.find((p) => p.id === preset)?.name ?? 'Your own'],
          ['Tempo', `${params.tempo} BPM`],
        ]}
      />

      <div className="wrap lab__transport">
        <button className="btn" onClick={toggle} aria-pressed={playing}>
          {playing ? <Stop size={18} weight="fill" /> : <Play size={18} weight="fill" />}
          {playing ? 'Stop' : 'Play sequence'}
          <kbd className="mono">Space</kbd>
        </button>
        <div className="lab__presets" role="radiogroup" aria-label="Presets">
          {PRESETS.map((p) => (
            <button key={p.id} role="radio" className="chip" aria-checked={preset === p.id} onClick={() => loadPreset(p.id)}>
              {p.name}
            </button>
          ))}
        </div>
        <button className="btn btn--ghost" onClick={share}>
          {copied === 'ok' ? <Check size={18} /> : <LinkSimple size={18} />}
          {copied === 'ok' ? 'Link copied' : copied === 'fail' ? 'Copy failed, use the address bar' : 'Copy patch link'}
        </button>
      </div>

      <section className="wrap" aria-label="Instrument">
        <div className="lab__case">
          <div className="lab__mod lab__mod--seq">
            <h2 className="lab__modname">Gantry</h2>
            <div className="lab__steps">
              {params.steps.map((s, i) => (
                <div className="lab__step" key={i} data-on={step === i || undefined}>
                  <Knob
                    label={`${i + 1}`}
                    value={s / 9}
                    onChange={(v) => set('steps', params.steps.map((x, j) => (j === i ? Math.round(v * 9) : x)))}
                    format={(v) => NOTE_NAMES[[0, 3, 5, 7, 10, 12, 15, 17, 19, 22][Math.round(v * 9)] % 12]}
                    ink="yellow"
                    defaultValue={0}
                  />
                  <span className="lab__led" aria-hidden />
                  <button className="lab__gate" aria-pressed={params.gates[i]} aria-label={`Step ${i + 1} gate`} onClick={() => set('gates', params.gates.map((g, j) => (j === i ? !g : g)))} />
                </div>
              ))}
            </div>
            <Knob label="TEMPO" value={(params.tempo - 60) / 120} onChange={(v) => set('tempo', Math.round(60 + v * 120))} format={(v) => `${Math.round(60 + v * 120)} BPM`} ink="blue" defaultValue={(112 - 60) / 120} />
          </div>

          <div className="lab__mod">
            <h2 className="lab__modname">Bowline</h2>
            <div className="lab__waves" role="radiogroup" aria-label="Wave shape">
              {(['sawtooth', 'square', 'triangle'] as OscillatorType[]).map((w) => (
                <button key={w} role="radio" className="chip" aria-checked={params.wave === w} onClick={() => set('wave', w)}>
                  {w === 'sawtooth' ? 'Saw' : w === 'square' ? 'Square' : 'Triangle'}
                </button>
              ))}
            </div>
            <Knob label="SUB" value={params.sub} onChange={(v) => set('sub', v)} format={pct} defaultValue={0.35} />
          </div>

          <div className="lab__mod">
            <h2 className="lab__modname">Sheave</h2>
            <Knob size="lg" label="CUTOFF" value={params.cutoff} onChange={(v) => set('cutoff', v)} format={hz} defaultValue={0.42} />
            <div className="lab__pair">
              <Knob label="RES" value={params.res} onChange={(v) => set('res', v)} format={pct} defaultValue={0.35} />
              <Knob label="ENV" value={params.envAmt} onChange={(v) => set('envAmt', v)} format={pct} ink="yellow" defaultValue={0.55} />
            </div>
          </div>

          <div className="lab__mod">
            <h2 className="lab__modname">Hitch</h2>
            <Knob label="ATTACK" value={params.attack} onChange={(v) => set('attack', v)} format={ms(0.001, 1.2)} ink="yellow" defaultValue={0.02} />
            <Knob label="DECAY" value={params.decay} onChange={(v) => set('decay', v)} format={ms(0.04, 2.5)} ink="yellow" defaultValue={0.32} />
          </div>

          <div className="lab__mod">
            <h2 className="lab__modname">Spool</h2>
            <Knob size="lg" label="TIME" value={params.time} onChange={(v) => set('time', v)} format={ms(0.05, 1.2)} defaultValue={0.36} />
            <div className="lab__pair">
              <Knob label="REPEATS" value={params.repeats} onChange={(v) => set('repeats', v)} format={pct} defaultValue={0.38} />
              <Knob label="MIX" value={params.mix} onChange={(v) => set('mix', v)} format={pct} defaultValue={0.28} />
            </div>
          </div>

          <div className="lab__mod lab__mod--out">
            <h2 className="lab__modname">Fairlead</h2>
            <Knob size="lg" label="VOLUME" value={params.volume} onChange={(v) => set('volume', v)} format={pct} defaultValue={0.7} />
            <LevelRuler />
          </div>
        </div>

        <Scope />

        <div className="lab__keys-wrap">
          <div className="lab__octave">
            <button className="btn btn--ghost btn--sm" onClick={() => setOctave((o) => Math.max(0, o - 1))} disabled={octave === 0}>
              Octave down <kbd className="mono">Z</kbd>
            </button>
            <span className="mono" aria-live="polite">
              Octave {octave + 1}
            </span>
            <button className="btn btn--ghost btn--sm" onClick={() => setOctave((o) => Math.min(2, o + 1))} disabled={octave === 2}>
              Octave up <kbd className="mono">X</kbd>
            </button>
          </div>
          <div className="lab__keys" role="group" aria-label="Keyboard">
            {KEYS.map((k) => (
              <button
                key={k.k}
                className="lab__key"
                data-black={k.black || undefined}
                data-held={held.has(k.semi) || undefined}
                aria-label={`Play ${NOTE_NAMES[k.semi % 12]}`}
                onPointerDown={(e) => {
                  e.preventDefault()
                  play(k.semi)
                  setHeld((h) => new Set(h).add(k.semi))
                }}
                onPointerUp={() =>
                  setHeld((h) => {
                    const n = new Set(h)
                    n.delete(k.semi)
                    return n
                  })
                }
                onPointerLeave={() =>
                  setHeld((h) => {
                    const n = new Set(h)
                    n.delete(k.semi)
                    return n
                  })
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    e.stopPropagation()
                    play(k.semi)
                  }
                }}
              >
                <span className="mono">{k.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

function Scope() {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduce = useReducedMotion()
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const g = c.getContext('2d')!
    const buf = new Float32Array(2048)
    let raf = 0
    const draw = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = c.clientWidth
      const h = c.clientHeight
      if (c.width !== w * dpr) {
        c.width = w * dpr
        c.height = h * dpr
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, w, h)
      const cs = getComputedStyle(c)
      g.strokeStyle = cs.getPropertyValue('--ink').trim() || '#15171c'
      g.lineWidth = 1.5
      g.lineJoin = 'round'
      g.beginPath()
      const has = engine.waveform(buf)
      // start the trace at a rising zero crossing so it holds still
      let start = 0
      if (has) for (let i = 1; i < 1024; i++) if (buf[i - 1] < 0 && buf[i] >= 0) { start = i; break }
      const n = 1024
      for (let i = 0; i < n; i++) {
        const v = has ? buf[start + i] : 0
        const x = (i / (n - 1)) * w
        const y = h / 2 - v * h * 0.42
        if (i === 0) g.moveTo(x, y)
        else g.lineTo(x, y)
      }
      g.stroke()
      if (!reduce) raf = requestAnimationFrame(draw)
    }
    draw()
    const id = reduce ? window.setInterval(draw, 250) : 0
    return () => {
      cancelAnimationFrame(raf)
      window.clearInterval(id)
    }
  }, [reduce])
  return (
    <figure className="lab__scope sheet-grid">
      <canvas ref={ref} aria-label="Oscilloscope trace of the output" role="img" />
    </figure>
  )
}
