import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <section className="wrap page-enter" style={{ paddingBlock: 'var(--s12)', display: 'grid', gap: 'var(--s2)', justifyItems: 'start' }}>
      <h1 className="display" style={{ fontSize: 'clamp(40px, 6vw, 80px)' }}>
        Nothing is patched here.
      </h1>
      <p style={{ color: 'var(--ink-2)', fontSize: 19 }}>This page does not exist. The case is still where you left it.</p>
      <Link to="/" className="btn">
        Back to the case
      </Link>
    </section>
  )
}
