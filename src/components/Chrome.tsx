import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { List, X } from '@phosphor-icons/react'
import { cartCount, useStore, type Theme } from '../state/store'

const LINKS = [
  { to: '/modules', label: 'Modules' },
  { to: '/build', label: 'Build' },
  { to: '/lab', label: 'Patch lab' },
]

export function Wordmark() {
  return (
    <Link to="/" className="wordmark" aria-label="Halyard, home">
      <span className="wordmark__jack" aria-hidden />
      <span className="display">HALYARD</span>
    </Link>
  )
}

export function Nav() {
  const { state } = useStore()
  const count = cartCount(state.cart)
  const [open, setOpen] = useState(false)
  const loc = useLocation()

  useEffect(() => setOpen(false), [loc.pathname])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <header className="nav">
      <div className="nav__inner">
        <Wordmark />
        <nav aria-label="Primary" className="nav__links">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} className="nav__link">
              {l.label}
            </NavLink>
          ))}
        </nav>
        <NavLink to="/order" className="nav__order" aria-label={`Order, ${count} item${count === 1 ? '' : 's'}`}>
          <span>Order</span>
          <span className="nav__count mono" data-empty={count === 0 || undefined} key={count}>
            {count}
          </span>
        </NavLink>
        <button className="icon-btn nav__menu" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((o) => !o)}>
          {open ? <X size={20} /> : <List size={20} />}
        </button>
      </div>
      {open && (
        <div id="mobile-menu" className="nav__sheet sheet-grid">
          {[...LINKS, { to: '/order', label: `Order (${count})` }].map((l) => (
            <NavLink key={l.to} to={l.to} className="nav__sheet-link display">
              {l.label}
            </NavLink>
          ))}
        </div>
      )}
    </header>
  )
}

const THEMES: { id: Theme; label: string }[] = [
  { id: 'system', label: 'Auto' },
  { id: 'light', label: 'Light table' },
  { id: 'dark', label: 'Night desk' },
]

export function Footer() {
  const { state, dispatch } = useStore()
  return (
    <footer className="footer">
      <div className="wrap footer__inner">
        <div className="footer__brand">
          <Wordmark />
          <p>Halyard is a design concept. The company, instruments, prices and specs are fictional, built to show interface and interaction work.</p>
        </div>
        <nav aria-label="Footer" className="footer__links">
          <Link to="/modules">Modules</Link>
          <Link to="/build">Build a case</Link>
          <Link to="/lab">Patch lab</Link>
          <Link to="/order">Order</Link>
        </nav>
        <div className="footer__theme" role="radiogroup" aria-label="Color theme">
          {THEMES.map((t) => (
            <button key={t.id} role="radio" className="chip" aria-checked={state.theme === t.id} onClick={() => dispatch({ type: 'theme', theme: t.id })}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </footer>
  )
}
