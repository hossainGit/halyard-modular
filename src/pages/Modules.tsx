import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MagnifyingGlass, X } from '@phosphor-icons/react'
import { Faceplate } from '../components/Faceplate'
import { PageHead } from '../components/PageHead'
import { GROUPS, MODULES, euro, type ModuleGroup } from '../data/modules'
import '../styles/modules.css'

type Sort = 'rack' | 'price-asc' | 'price-desc' | 'hp'

const SORTS: { id: Sort; label: string }[] = [
  { id: 'rack', label: 'Case order' },
  { id: 'hp', label: 'Narrowest first' },
  { id: 'price-asc', label: 'Price, low to high' },
  { id: 'price-desc', label: 'Price, high to low' },
]

export default function Modules() {
  // filters live in the URL, so a filtered view can be shared or bookmarked
  const [params, setParams] = useSearchParams()
  const groups = (params.get('g')?.split(',').filter(Boolean) ?? []) as ModuleGroup[]
  const sort = (params.get('sort') as Sort) || 'rack'
  const q = params.get('q') ?? ''

  const update = (next: { g?: string[]; sort?: Sort; q?: string }) => {
    const p = new URLSearchParams(params)
    const set = (k: string, v: string | undefined) => (v ? p.set(k, v) : p.delete(k))
    if (next.g) set('g', next.g.join(','))
    if (next.sort) set('sort', next.sort === 'rack' ? undefined : next.sort)
    if (next.q !== undefined) set('q', next.q.trim() ? next.q : undefined)
    setParams(p, { replace: true })
  }

  const toggle = (g: ModuleGroup) => update({ g: groups.includes(g) ? groups.filter((x) => x !== g) : [...groups, g] })

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const out = MODULES.filter(
      (m) =>
        (groups.length === 0 || groups.includes(m.group)) &&
        (!needle || `${m.name} ${m.kind} ${m.line} ${m.group}`.toLowerCase().includes(needle)),
    )
    if (sort === 'hp') out.sort((a, b) => a.hp - b.hp)
    if (sort === 'price-asc') out.sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') out.sort((a, b) => b.price - a.price)
    return out
  }, [groups, q, sort])

  const hp = list.reduce((n, m) => n + m.hp, 0)
  const filtered = groups.length > 0 || q.trim() !== ''

  return (
    <div className="modules page-enter">
      <PageHead
        title="Modules"
        lede="Each panel is drawn at its true width, so you can see how much of a case it takes."
        fields={[
          ['Sheet', 'Catalog'],
          ['Range', `${MODULES.length} modules, ${MODULES.reduce((n, m) => n + m.hp, 0)} HP`],
          ['Format', 'Eurorack, 3U'],
        ]}
      />

      <div className="wrap modules__filters" role="search">
        <div className="modules__search field">
          <label htmlFor="mod-q" className="sr-only">
            Search modules
          </label>
          <MagnifyingGlass size={18} aria-hidden className="modules__search-icon" />
          <input id="mod-q" className="input" type="search" placeholder="Search by name or job, like delay" value={q} onChange={(e) => update({ q: e.target.value })} />
        </div>
        <div className="modules__chips" role="group" aria-label="Filter by function">
          {GROUPS.map((g) => (
            <button key={g} className="chip" aria-pressed={groups.includes(g)} onClick={() => toggle(g)}>
              {g}
            </button>
          ))}
        </div>
        <div className="field modules__sort">
          <label htmlFor="mod-sort" className="sr-only">
            Sort
          </label>
          <select id="mod-sort" className="select" value={sort} onChange={(e) => update({ sort: e.target.value as Sort })}>
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="wrap">
      <div className="modules__count" aria-live="polite">
        <span className="mono">
          {list.length} of {MODULES.length} modules, {hp} HP
        </span>
        {filtered && (
          <button className="btn btn--ghost btn--sm" onClick={() => setParams({}, { replace: true })}>
            <X size={14} /> Clear filters
          </button>
        )}
      </div>
      </div>

      {list.length === 0 ? (
        <div className="wrap">
          <div className="modules__empty sheet-grid">
            <div className="modules__empty-slot" aria-hidden />
            <div>
              <h2 className="display">No module matches that.</h2>
              <p>Try a function instead of a name, or clear the filters to see all eight.</p>
              <button className="btn" onClick={() => setParams({}, { replace: true })}>
                Show all modules
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="modules__shelf-wrap">
          <ul className="modules__shelf wrap">
            {list.map((m) => (
              <li key={m.slug} style={{ ['--hpw' as string]: m.hp }}>
                <Link to={`/modules/${m.slug}`} className="shelf-item">
                  <Faceplate module={m} className="shelf-item__plate" />
                  <span className="shelf-item__name">{m.name}</span>
                  <span className="shelf-item__kind">{m.kind}</span>
                  <span className="shelf-item__meta mono">
                    {m.hp} HP
                    <br />
                    {euro(m.price)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
