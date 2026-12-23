import { lazy, Suspense, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowCounterClockwise, Plugs, SpeakerHigh, SpeakerSlash, X } from '@phosphor-icons/react'
import { engine } from '../audio/engine'
import { evaluate, HERO_GOAL, HERO_PRESET, jackOf, labelOf, typeOf, validate, type Cable } from '../audio/patch'
import { LevelRuler } from '../components/LevelRuler'
import { Faceplate } from '../components/Faceplate'
import { CASE_BY_ID, MODULE_BY_SLUG, MODULES, euro } from '../data/modules'
import { cartCount, useStore } from '../state/store'
import { useReducedMotion, useResolvedTheme } from '../state/hooks'
import '../styles/home.css'

const PatchScene = lazy(() => import('../three/PatchScene'))

const ALL_JACKS = MODULES.flatMap((m) => m.jacks.map((j) => `${m.slug}.${j.id}`))
const OUTPUTS = ALL_JACKS.filter((k) => jackOf(k)?.dir === 'out')
const INPUTS = ALL_JACKS.filter((k) => jackOf(k)?.dir === 'in')

let cableSeq = 100

export function Home() {
  const [cables, setCables] = useState<Cable[]>(HERO_PRESET)
  const [fault, setFault] = useState<string | null>(null)
  const [hoverJack, setHoverJack] = useState<string | null>(null)
  const [muted, setMuted] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)
  const [active, setActive] = useState(true)
  const [sceneReady, setSceneReady] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const hintRef = useRef<HTMLDivElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const theme = useResolvedTheme()
  const status = useMemo(() => evaluate(cables), [cables])
  const goalDone = cables.some((c) => c.to === HERO_GOAL.to)

  // follow the cables into the audio graph
  useEffect(() => {
    engine.setRouting(status.routing)
    if (engine.ready && status.routing.clock && !engine.running) engine.start()
    if (!status.routing.clock && engine.running) engine.stop()
  }, [status])

  useEffect(() => {
    engine.setMuted(muted)
  }, [muted])

  // render the canvas only while the hero is on screen and the tab is visible
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting && document.visibilityState === 'visible'), { threshold: 0.02 })
    io.observe(el)
    const onVis = () => setActive(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVis)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  const patch = (from: string, to: string) => {
    setFault(null)
    setCables((cs) => [...cs, { id: `c${cableSeq++}`, from, to }])
    engine.ensure().then(() => {
      if (!engine.running) engine.start()
    })
  }
  const unpatch = (id: string) => setCables((cs) => cs.filter((c) => c.id !== id))
  const reset = () => {
    setFault(null)
    setCables(HERO_PRESET)
  }

  const stateLabel = fault ? 'Fault' : status.state === 'sounding' ? (muted ? 'Muted' : 'Sounding') : status.state === 'fault' ? 'Fault' : 'Silent'
  const stateKey = fault ? 'fault' : status.state

  return (
    <div className="home">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__stage sheet-grid" ref={stage} data-ready={sceneReady || undefined}>
          <Suspense fallback={null}>
            <PatchScene
              cables={cables}
              reduced={reduced}
              onPatch={patch}
              onUnpatch={unpatch}
              onFault={(_, reason) => setFault(reason)}
              onHover={setHoverJack}
              onReady={() => setSceneReady(true)}
              hintRef={hintRef}
              hintJack={goalDone ? null : HERO_GOAL.from}
              tipRef={tipRef}
              themeKey={theme}
              active={active}
              label="A Halyard 84 HP case drawn on a patch sheet. Drag cables between jacks to patch it."
            />
          </Suspense>
          <div ref={hintRef} className="hero__hint" aria-hidden>
            <span className="hero__hint-leg" />
            <span className="hero__hint-box mono">
              <span className="hint-long">Drag from here to FAIRLEAD IN</span>
              <span className="hint-short">Tap here, then FAIRLEAD IN</span>
            </span>
          </div>
          <div ref={tipRef} className="hero__tip mono" aria-hidden>
            {hoverJack && (
              <>
                <strong>{labelOf(hoverJack)}</strong> {jackOf(hoverJack)?.dir === 'out' ? 'output' : 'input'}, {typeOf(hoverJack) === 'cv' ? 'CV' : typeOf(hoverJack)}
              </>
            )}
          </div>
        </div>

        <div className="hero__copy">
          <h1 id="hero-title" className="display">
            Every patch starts on paper.
          </h1>
          <p>Halyard makes Eurorack modules for musicians who think in cables. Drag the last lead into place to hear it.</p>
          <div className="hero__ctas">
            <Link to="/build" className="btn">
              Build a case
            </Link>
            <Link to="/modules" className="btn btn--ghost">
              Browse modules
            </Link>
          </div>
        </div>

        <aside className="readout" aria-label="Patch status">
          <div className="readout__row">
            <span className="readout__state mono" data-state={stateKey}>
              {stateLabel}
            </span>
            <LevelRuler />
            <button className="icon-btn" onClick={() => setMuted((m) => !m)} aria-pressed={muted} aria-label={muted ? 'Unmute' : 'Mute'}>
              {muted ? <SpeakerSlash size={18} /> : <SpeakerHigh size={18} />}
            </button>
          </div>
          <p className="readout__msg" role="status" aria-live="polite">
            {fault ?? status.message}
          </p>
          <div className="readout__actions">
            <button className="btn btn--ghost btn--sm" aria-expanded={panelOpen} aria-controls="patch-panel" onClick={() => setPanelOpen((o) => !o)}>
              <Plugs size={16} /> Cables ({cables.length})
            </button>
            <button className="btn btn--ghost btn--sm" onClick={reset} disabled={cables === HERO_PRESET}>
              <ArrowCounterClockwise size={16} /> Reset patch
            </button>
          </div>
          {panelOpen && (
            <PatchPanel
              cables={cables}
              onPatch={(f, t) => {
                patch(f, t)
                // close the drawer so the case is visible when the new cable sounds
                setPanelOpen(false)
              }}
              onUnpatch={unpatch}
            />
          )}
        </aside>
      </section>

      <Notation />
      <Range />
      <Tools />
    </div>
  )
}

function PatchPanel({ cables, onPatch, onUnpatch }: { cables: Cable[]; onPatch: (f: string, t: string) => void; onUnpatch: (id: string) => void }) {
  const [from, setFrom] = useState(HERO_GOAL.from)
  const [to, setTo] = useState(HERO_GOAL.to)
  const [error, setError] = useState<string | null>(null)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const v = validate(from, to, cables)
    if (!v.ok) return setError(v.reason)
    setError(null)
    onPatch(v.from, v.to)
  }
  return (
    <div id="patch-panel" className="patch-panel">
      <ul className="patch-panel__list">
        {cables.map((c) => (
          <li key={c.id}>
            <span className="patch-panel__ink" data-ink={typeOf(c.from)} aria-hidden />
            <span className="mono">
              {labelOf(c.from)} <span aria-hidden>to</span> {labelOf(c.to)}
            </span>
            <button className="icon-btn" aria-label={`Unplug ${labelOf(c.from)} to ${labelOf(c.to)}`} onClick={() => onUnpatch(c.id)}>
              <X size={14} />
            </button>
          </li>
        ))}
      </ul>
      <form className="patch-panel__form" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="pp-from">From output</label>
          <select id="pp-from" className="select" value={from} onChange={(e) => setFrom(e.target.value)}>
            {OUTPUTS.map((k) => (
              <option key={k} value={k}>
                {labelOf(k)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="pp-to">To input</label>
          <select id="pp-to" className="select" value={to} onChange={(e) => setTo(e.target.value)} aria-invalid={!!error} aria-describedby={error ? 'pp-err' : undefined}>
            {INPUTS.map((k) => (
              <option key={k} value={k}>
                {labelOf(k)}
              </option>
            ))}
          </select>
          {error && (
            <span id="pp-err" className="error">
              {error}
            </span>
          )}
        </div>
        <button className="btn btn--sm" type="submit">
          Patch cable
        </button>
      </form>
    </div>
  )
}

function Notation() {
  return (
    <section className="notation wrap" aria-labelledby="notation-title">
      <div className="notation__text">
        <h2 id="notation-title" className="display">
          Three inks, one meaning each.
        </h2>
        <p>
          On a Halyard sheet, red carries audio, yellow carries control voltage, and blue carries gates and clock. Outputs sit in black boxes. Inputs never do, so you can read a patch at
          arm’s length.
        </p>
      </div>
      <figure className="notation__figure sheet-grid">
        <svg viewBox="0 0 640 360" role="img" aria-label="Legend: a red audio cable, a yellow control voltage cable and a blue gate cable crossing between output and input jacks.">
          <g className="notation__cables">
            <path d="M 70 70 C 260 70, 260 290, 560 290" stroke="var(--red)" />
            <path d="M 70 180 C 300 180, 330 40, 560 70" stroke="var(--yellow)" />
            <path d="M 70 290 C 260 290, 360 170, 560 180" stroke="var(--blue)" />
          </g>
          {[
            [70, 70, 'out', 'AUDIO OUT'],
            [70, 180, 'out', 'CV OUT'],
            [70, 290, 'out', 'GATE OUT'],
            [560, 70, 'in', 'CV IN'],
            [560, 180, 'in', 'GATE IN'],
            [560, 290, 'in', 'AUDIO IN'],
          ].map(([x, y, dir, label]) => (
            <g key={label as string} transform={`translate(${x} ${y})`}>
              {dir === 'out' && <rect x={-22} y={-46} width={44} height={68} fill="var(--ink)" />}
              <circle r={14} fill="var(--paper)" stroke={dir === 'out' ? 'var(--paper)' : 'var(--ink)'} strokeWidth={1.5} />
              <circle r={7} fill="var(--ink)" />
              <text y={-24} textAnchor="middle" fontFamily="var(--font-mono)" fontSize={9} fill={dir === 'out' ? 'var(--paper)' : 'var(--ink-2)'}>
                {(label as string).split(' ')[0]}
              </text>
              <text y={40} textAnchor="middle" fontFamily="var(--font-mono)" fontSize={12} fill="var(--ink)">
                {label}
              </text>
            </g>
          ))}
        </svg>
        <figcaption className="notation__legend">
          <span data-ink="audio">Audio</span>
          <span data-ink="cv">Control voltage</span>
          <span data-ink="gate">Gate and clock</span>
        </figcaption>
      </figure>
    </section>
  )
}

function Range() {
  const total = MODULES.reduce((n, m) => n + m.hp, 0)
  return (
    <section className="range" aria-labelledby="range-title">
      <div className="wrap">
        <h2 id="range-title" className="display">
          Eight modules. {total} HP.
        </h2>
        <p className="range__sub">Shown at true width. A Skiff 84 case holds the whole range with six HP to spare.</p>
      </div>
      <div className="range__rail">
        <ul className="range__row">
          {MODULES.map((m) => (
            <li key={m.slug} style={{ ['--hpw' as string]: m.hp }}>
              <Link to={`/modules/${m.slug}`} className="range__item">
                <Faceplate module={m} className="range__plate" />
                <span className="range__name">{m.name}</span>
                <span className="range__meta mono">
                  {m.hp} HP
                  <br />
                  {euro(m.price)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Tools() {
  const { state } = useStore()
  const used = state.build.placed.reduce((n, p) => n + (MODULE_BY_SLUG[p.slug]?.hp ?? 0), 0)
  const kase = CASE_BY_ID[state.build.caseId]
  const items = cartCount(state.cart)
  const rows = [
    {
      to: '/build',
      title: 'Build a case',
      body: 'Fit modules into a Skiff case. HP, power draw and price add up as you go.',
      live: state.build.placed.length ? `Your ${kase.name}: ${used} of ${kase.hp} HP used` : `Your ${kase.name} is empty`,
    },
    {
      to: '/lab',
      title: 'Patch lab',
      body: 'Play the full voice from your keyboard, shape it with eleven knobs, share it as a link.',
      live: 'Eight steps, one voice',
    },
    {
      to: '/order',
      title: 'Order',
      body: 'Check out a build in three steps. Nothing is charged; the shop is part of the concept.',
      live: items ? `${items} item${items === 1 ? '' : 's'} waiting` : 'Nothing in your order yet',
    },
  ]
  return (
    <section className="tools wrap" aria-labelledby="tools-title">
      <h2 id="tools-title" className="display">
        The rest of the shop works too.
      </h2>
      <ul className="tools__list">
        {rows.map((r) => (
          <li key={r.to}>
            <Link to={r.to} className="tools__row">
              <span className="tools__title display">{r.title}</span>
              <span className="tools__body">{r.body}</span>
              <span className="tools__live">{r.live}</span>
              <ArrowRight className="tools__arrow" size={28} aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
