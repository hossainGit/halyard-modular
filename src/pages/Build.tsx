import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Reorder, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, Plus, Trash } from '@phosphor-icons/react'
import { Faceplate } from '../components/Faceplate'
import { PageHead } from '../components/PageHead'
import { CASES, CASE_BY_ID, MODULE_BY_SLUG, MODULES, euro } from '../data/modules'
import { useStore, type Placed } from '../state/store'
import '../styles/build.css'

export default function Build() {
  const { state, dispatch } = useStore()
  const nav = useNavigate()
  const reduce = useReducedMotion()
  const { caseId, placed } = state.build
  const kase = CASE_BY_ID[caseId]
  const [selected, setSelected] = useState<string | null>(null)
  const [undo, setUndo] = useState<Placed[] | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const itemRefs = useRef(new Map<string, HTMLLIElement>())

  const mods = placed.map((p) => ({ ...p, m: MODULE_BY_SLUG[p.slug] }))
  const used = mods.reduce((n, p) => n + p.m.hp, 0)
  const free = kase.hp - used
  const p12 = mods.reduce((n, p) => n + p.m.power.p12, 0)
  const n12 = mods.reduce((n, p) => n + p.m.power.n12, 0)
  const overHp = used > kase.hp
  const overPower = p12 > kase.psu
  const total = kase.price + mods.reduce((n, p) => n + p.m.price, 0)
  const sel = mods.find((p) => p.uid === selected) ?? null

  useEffect(() => {
    if (selected && !placed.some((p) => p.uid === selected)) setSelected(null)
  }, [placed, selected])

  // moving a case smaller can strand modules: say so instead of silently dropping them
  const chooseCase = (id: string) => {
    const next = CASE_BY_ID[id]
    dispatch({ type: 'build/case', caseId: id })
    setNotice(used > next.hp ? `${used} HP of modules will not fit in a ${next.name}. Remove ${used - next.hp} HP or pick a larger case.` : null)
  }

  useEffect(() => {
    if (!overHp) setNotice(null)
  }, [overHp])

  const focusItem = (uid: string) => requestAnimationFrame(() => itemRefs.current.get(uid)?.focus())

  const onItemKey = (e: KeyboardEvent<HTMLLIElement>, uid: string) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      dispatch({ type: 'build/move', uid, by: e.key === 'ArrowLeft' ? -1 : 1 })
      focusItem(uid)
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      dispatch({ type: 'build/remove', uid })
    }
  }

  const clear = () => {
    setUndo(placed)
    dispatch({ type: 'build/clear' })
  }

  return (
    <div className="build page-enter">
      <PageHead
        title="Build a case"
        lede="Fill a Skiff case with modules. Width, power and price add up as you go, and your build is saved in this browser."
        fields={[
          ['Sheet', 'Case builder'],
          ['Case', `${kase.name}, ${kase.hp} HP`],
          ['Used', `${used} of ${kase.hp} HP`],
        ]}
      />

      <div className="wrap build__cases" role="radiogroup" aria-label="Case size">
        {CASES.map((c) => (
          <button key={c.id} role="radio" aria-checked={c.id === caseId} className="case-opt" onClick={() => chooseCase(c.id)}>
            <span className="case-opt__name">{c.name}</span>
            <span className="mono">
              {c.hp} HP <span aria-hidden>/</span> {c.psu} mA
            </span>
            <span className="mono">{euro(c.price)}</span>
          </button>
        ))}
      </div>

      <section className="wrap build__stage" aria-label={`${kase.name} case, ${used} of ${kase.hp} HP used`}>
        <div className="rack" data-over={overHp || undefined} style={{ ['--case-hp' as string]: Math.max(kase.hp, used) }}>
          {placed.length === 0 ? (
            <div className="rack__empty">
              <p className="display">This case is empty.</p>
              <p>Add a module from the list below. The Skiff {kase.hp} holds {kase.hp} HP.</p>
            </div>
          ) : (
            <Reorder.Group axis="x" values={placed} onReorder={(v) => dispatch({ type: 'build/reorder', placed: v })} className="rack__row" aria-label="Modules in the case. Drag to reorder, or focus one and use the arrow keys.">
              {mods.map((p) => (
                <Reorder.Item
                  key={p.uid}
                  value={placed.find((x) => x.uid === p.uid)!}
                  className="rack__item"
                  style={{ ['--hpw' as string]: p.m.hp }}
                  data-selected={selected === p.uid || undefined}
                  tabIndex={0}
                  ref={(el: HTMLLIElement | null) => {
                    if (el) itemRefs.current.set(p.uid, el)
                    else itemRefs.current.delete(p.uid)
                  }}
                  aria-label={`${p.m.name}, ${p.m.hp} HP`}
                  onFocus={() => setSelected(p.uid)}
                  onClick={() => setSelected(p.uid)}
                  onKeyDown={(e: KeyboardEvent<HTMLLIElement>) => onItemKey(e, p.uid)}
                  whileDrag={reduce ? undefined : { y: -12, zIndex: 2 }}
                  layout={reduce ? undefined : 'position'}
                  transition={{ type: 'spring', stiffness: 520, damping: 42 }}
                >
                  <Faceplate module={p.m} className="rack__plate" stretch />
                </Reorder.Item>
              ))}
            </Reorder.Group>
          )}
          {free > 0 && placed.length > 0 && (
            <div className="rack__free" style={{ ['--hpw' as string]: free }}>
              <span className="mono">{free} HP free</span>
            </div>
          )}
        </div>
        <HpRuler caseHp={kase.hp} used={used} />

        <div className="build__toolbar" aria-live="polite">
          {sel ? (
            <>
              <span className="build__sel">
                <strong>{sel.m.name}</strong> selected
              </span>
              <button className="btn btn--ghost btn--sm" onClick={() => (dispatch({ type: 'build/move', uid: sel.uid, by: -1 }), focusItem(sel.uid))} disabled={mods[0]?.uid === sel.uid}>
                <ArrowLeft size={16} /> Move left
              </button>
              <button className="btn btn--ghost btn--sm" onClick={() => (dispatch({ type: 'build/move', uid: sel.uid, by: 1 }), focusItem(sel.uid))} disabled={mods[mods.length - 1]?.uid === sel.uid}>
                Move right <ArrowRight size={16} />
              </button>
              <button className="btn btn--ghost btn--sm" onClick={() => dispatch({ type: 'build/remove', uid: sel.uid })}>
                <Trash size={16} /> Remove
              </button>
            </>
          ) : undo ? (
            <>
              <span className="build__sel">Case cleared.</span>
              <button
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  dispatch({ type: 'build/reorder', placed: undo })
                  setUndo(null)
                }}
              >
                Undo
              </button>
            </>
          ) : (
            <span className="build__sel build__sel--quiet">{placed.length ? 'Select a module to move or remove it. Drag works too.' : 'Nothing placed yet.'}</span>
          )}
        </div>
        {notice && (
          <p className="build__notice" role="alert">
            {notice}
          </p>
        )}
      </section>

      <div className="wrap build__lower">
        <section className="palette" aria-labelledby="palette-title">
          <h2 id="palette-title">Add modules</h2>
          <ul>
            {MODULES.map((m) => {
              const fits = m.hp <= free
              const reason = fits ? '' : `Needs ${m.hp} HP, ${Math.max(0, free)} free`
              return (
                <li key={m.slug} className="palette__row">
                  <Faceplate module={m} className="palette__thumb" />
                  <div className="palette__text">
                    <Link to={`/modules/${m.slug}`} className="palette__name">
                      {m.name}
                    </Link>
                    <span className="palette__kind">{m.kind}</span>
                  </div>
                  <span className="mono palette__nums">
                    {m.hp} HP
                    <br />
                    {m.power.p12} mA
                  </span>
                  <span className="mono palette__price">{euro(m.price)}</span>
                  <div className="palette__add">
                    <button
                      className="btn btn--sm"
                      disabled={!fits}
                      aria-describedby={fits ? undefined : `why-${m.slug}`}
                      onClick={() => {
                        dispatch({ type: 'build/add', slug: m.slug })
                        setUndo(null)
                      }}
                    >
                      <Plus size={14} /> Add
                    </button>
                    {!fits && (
                      <span id={`why-${m.slug}`} className="palette__why">
                        {reason}
                      </span>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        <aside className="summary" aria-labelledby="summary-title">
          <h2 id="summary-title">This build</h2>
          <dl className="summary__nums">
            <div data-state={overHp ? 'fault' : undefined}>
              <dt>Width</dt>
              <dd className="num">
                {used}
                <small> / {kase.hp} HP</small>
              </dd>
            </div>
            <div data-state={overPower ? 'fault' : undefined}>
              <dt>+12 V</dt>
              <dd className="num">
                {p12}
                <small> / {kase.psu} mA</small>
              </dd>
            </div>
            <div>
              <dt>−12 V</dt>
              <dd className="num">
                {n12}
                <small> mA</small>
              </dd>
            </div>
            <div>
              <dt>Total</dt>
              <dd className="num">{euro(total)}</dd>
            </div>
          </dl>
          {overPower && (
            <p className="summary__fault" role="alert">
              The power supply is short by {p12 - kase.psu} mA. Pick a larger case or remove a module.
            </p>
          )}
          <p className="summary__note">Includes the {kase.name} case at {euro(kase.price)}.</p>
          <div className="summary__actions">
            <button
              className="btn"
              disabled={overHp || overPower || placed.length === 0}
              onClick={() => {
                dispatch({ type: 'build/toCart' })
                nav('/order')
              }}
            >
              Send to order
            </button>
            <button className="btn btn--ghost" onClick={clear} disabled={placed.length === 0}>
              Clear case
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}

function HpRuler({ caseHp, used }: { caseHp: number; used: number }) {
  return (
    <svg className="hp-ruler" viewBox={`0 0 ${caseHp} 3`} preserveAspectRatio="none" aria-hidden>
      {Array.from({ length: caseHp + 1 }, (_, i) => (
        <line
          key={i}
          x1={i}
          x2={i}
          y1={0}
          y2={i % 12 === 0 ? 3 : i % 4 === 0 ? 2 : 1.2}
          stroke={i <= used ? 'var(--ink)' : 'var(--print)'}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  )
}
