import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { Footer, Nav } from './components/Chrome'
import { Home } from './pages/Home'
import { engine } from './audio/engine'

const Modules = lazy(() => import('./pages/Modules'))
const ModuleDetail = lazy(() => import('./pages/ModuleDetail'))
const Build = lazy(() => import('./pages/Build'))
const Lab = lazy(() => import('./pages/Lab'))
const Order = lazy(() => import('./pages/Order'))
const NotFound = lazy(() => import('./pages/NotFound'))

const TITLES: Record<string, string> = {
  '/': 'Halyard Modular',
  '/modules': 'Modules | Halyard',
  '/build': 'Build a case | Halyard',
  '/lab': 'Patch lab | Halyard',
  '/order': 'Order | Halyard',
}

function RouteEffects() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = TITLES[pathname] ?? 'Halyard Modular'
    // each page owns the voice while it is open
    return () => {
      engine.stop()
      engine.setRouting({ ...engine.routing, out: false })
    }
  }, [pathname])
  return null
}

export function App() {
  return (
    <>
      <a className="sr-only" href="#main">
        Skip to content
      </a>
      <RouteEffects />
      <Nav />
      <main id="main">
        <Suspense fallback={<div className="route-loading" aria-busy="true" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/modules" element={<Modules />} />
            <Route path="/modules/:slug" element={<ModuleDetail />} />
            <Route path="/build" element={<Build />} />
            <Route path="/lab" element={<Lab />} />
            <Route path="/order" element={<Order />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </>
  )
}
