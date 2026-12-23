import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check, Play, Stop } from '@phosphor-icons/react'
import { Faceplate } from '../components/Faceplate'
import { CASE_BY_ID, MODULE_BY_SLUG, MODULES, euro } from '../data/modules'
import { DEFAULT_PARAMS, engine, FULL_ROUTING, type Routing, type VoiceParams } from '../audio/engine'

type VoiceDemo = { params?: Partial<VoiceParams>; routing?: Partial<Routing> }
import { useStore } from '../state/store'
import NotFound from './NotFound'
import '../styles/modules.css'

function useFlash(ms = 1600) {
  const [on, setOn] = useState(false)
  const t = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(t.current), [])
  return [
    on,
    () => {
      setOn(true)
      window.clearTimeout(t.current)
      t.current = window.setTimeout(() => setOn(false), ms)
    },
  ] as const
}

export default function ModuleDetail() {
  const { slug = '' } = useParams()
  const m = MODULE_BY_SLUG[slug]
  const { state, dispatch } = useStore()
  const [active, setActive] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const [addedOrder, flashOrder] = useFlash()
  const [addedCase, flashCase] = useFlash()
  const stopTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    setActive(null)
    setPlaying(false)
    if (m) document.title = `${m.name} | Halyard`
    return () => {
      window.clearTimeout(stopTimer.current)
      engine.stop()
      engine.setRouting({ ...engine.routing, out: false })
    }
  }, [slug, m])

  if (!m) return <NotFound />

  const idx = MODULES.indexOf(m)
  const prev = MODULES[(idx - 1 + MODULES.length) % MODULES.length]
  const next = MODULES[(idx + 1) % MODULES.length]
  const kase = CASE_BY_ID[state.build.caseId]
  const used = state.build.placed.reduce((n, p) => n + (MODULE_BY_SLUG[p.slug]?.hp ?? 0), 0)
  const fits = used + m.hp <= kase.hp

  const demo = async () => {
    if (playing) {
      engine.stop()
      engine.setRouting({ ...engine.routing, out: false })
      setPlaying(false)
      return
    }
    await engine.ensure()
    const d: VoiceDemo = DEMOS[m.slug] ?? {}
    engine.setParams({ ...DEFAULT_PARAMS, ...d.params })
    engine.setRouting({ ...FULL_ROUTING, ...d.routing })
    engine.start()
    setPlaying(true)
    window.clearTimeout(stopTimer.current)
    stopTimer.current = window.setTimeout(() => {
      engine.stop()
      engine.setRouting({ ...engine.routing, out: false })
      setPlaying(false)
    }, 6000)
  }

  const row = (id: string) => ({
    'data-active': active === id || undefined,
    onPointerEnter: () => setActive(id),
    onPointerLeave: () => setActive(null),
  })

  return (
    <div className="detail wrap page-enter" key={slug}>
      <nav className="detail__crumbs" aria-label="Breadcrumb">
        <Link to="/modules">Modules</Link>
        <span aria-hidden>/</span>
        <span aria-current="page">{m.name}</span>
      </nav>

      <div className="detail__grid">
        <div className="detail__panel sheet-grid">
          <Faceplate module={m} className="detail__plate" interactive active={active} onActive={setActive} title={`${m.name} faceplate. Hover a control to see what it does.`} />
        </div>

        <div className="detail__info">
          <h1 className="display">{m.name}</h1>
          <p className="detail__kind">{m.kind}</p>
          <p className="detail__desc">{m.description}</p>

          <div className="detail__buy">
            <span className="detail__price">{euro(m.price)}</span>
            <button
              className="btn"
              onClick={() => {
                dispatch({ type: 'cart/add', sku: m.slug })
                flashOrder()
              }}
            >
              {addedOrder ? (
                <>
                  <Check size={18} /> Added to order
                </>
              ) : (
                'Add to order'
              )}
            </button>
            <button
              className="btn btn--ghost"
              disabled={!fits}
              title={fits ? undefined : `Your ${kase.name} has ${kase.hp - used} HP free; ${m.name} needs ${m.hp}.`}
              onClick={() => {
                dispatch({ type: 'build/add', slug: m.slug })
                flashCase()
              }}
            >
              {addedCase ? (
                <>
                  <Check size={18} /> In your case
                </>
              ) : fits ? (
                'Put in my case'
              ) : (
                'Case is full'
              )}
            </button>
            <button className="btn btn--ghost" onClick={demo} aria-pressed={playing}>
              {playing ? <Stop size={18} weight="fill" /> : <Play size={18} weight="fill" />} {playing ? 'Stop' : 'Hear it'}
            </button>
          </div>

          <dl className="detail__specs">
            <div>
              <dt>Width</dt>
              <dd>
                {m.hp} <small>HP</small>
              </dd>
            </div>
            <div>
              <dt>Depth</dt>
              <dd>
                {m.depthMm} <small>mm</small>
              </dd>
            </div>
            <div>
              <dt>+12 V draw</dt>
              <dd>
                {m.power.p12} <small>mA</small>
              </dd>
            </div>
            <div>
              <dt>−12 V draw</dt>
              <dd>
                {m.power.n12} <small>mA</small>
              </dd>
            </div>
          </dl>

          <section className="detail__parts" aria-labelledby="parts-title">
            <h2 id="parts-title">What every control does</h2>
            <p className="detail__hint">Hover a row or a part of the panel; the other side lights up.</p>
            <div className="detail__parts-grid">
              <div>
                <h3>Controls</h3>
                <ul className="parts">
                  {m.controls
                    .filter((c) => c.kind !== 'led')
                    .map((c) => (
                      <li key={c.id} {...row(c.id)}>
                        <span className="mono">{c.label || c.id.toUpperCase()}</span>
                        <span>{c.help}</span>
                      </li>
                    ))}
                </ul>
              </div>
              <div>
                <h3>Jacks</h3>
                <ul className="parts">
                  {m.jacks.map((j) => (
                    <li key={j.id} {...row(j.id)} data-ink={j.type}>
                      <span className="mono">
                        <span className="parts__ink" aria-hidden />
                        {j.label}
                      </span>
                      <span>
                        {j.dir === 'out' ? 'Output. ' : 'Input. '}
                        {j.help}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </div>
      </div>

      <nav className="detail__pager" aria-label="More modules">
        <Link to={`/modules/${prev.slug}`}>
          <span>Previous</span>
          <span className="display">{prev.name}</span>
        </Link>
        <Link to={`/modules/${next.slug}`}>
          <span>Next</span>
          <span className="display">{next.name}</span>
        </Link>
      </nav>
    </div>
  )
}

const DEMOS: Record<string, VoiceDemo> = {
  bowline: { params: { cutoff: 0.8, envAmt: 0.2, mix: 0.12, sub: 0.6 } },
  sheave: { params: { cutoff: 0.18, res: 0.75, envAmt: 0.9, decay: 0.4, mix: 0.1 } },
  gantry: { params: { steps: [0, 2, 4, 7, 9, 7, 4, 2], gates: Array(8).fill(true), mix: 0.15 } },
  hitch: { params: { attack: 0.55, decay: 0.6, tempo: 70, gates: [true, false, false, false, true, false, false, false] } },
  cleat: { params: { decay: 0.12, gates: Array(8).fill(true), mix: 0.08 } },
  spool: { params: { mix: 0.62, repeats: 0.7, time: 0.48, gates: [true, false, false, true, false, false, true, false] } },
  bight: { params: { tempo: 150, decay: 0.08, wave: 'square', mix: 0.1 } },
  fairlead: { params: { volume: 0.6, mix: 0.2 } },
}
