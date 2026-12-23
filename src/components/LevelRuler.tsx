import { useEffect, useRef } from 'react'
import { engine } from '../audio/engine'

const TICKS = 24

/** Output level drawn as ruler ticks; driven outside React with rAF: fast attack, slow release, so short notes still register. */
export function LevelRuler({ label = 'Output level' }: { label?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ticks = Array.from(el.querySelectorAll<HTMLSpanElement>('span'))
    let shown = 0
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const target = engine.level()
      const rate = target > shown ? 60 : 3.5
      shown += (target - shown) * (1 - Math.exp(-rate * dt))
      const lit = Math.round(shown * TICKS)
      for (let i = 0; i < TICKS; i++) {
        const on = i < lit
        const state = on ? (i >= TICKS - 4 ? 'hot' : 'on') : 'off'
        if (ticks[i].dataset.s !== state) ticks[i].dataset.s = state
      }
      el.setAttribute('aria-valuenow', String(Math.round(shown * 100)))
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div ref={ref} className="ruler" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
      {Array.from({ length: TICKS }, (_, i) => (
        <span key={i} data-s="off" data-major={i % 4 === 0 ? '' : undefined} />
      ))}
    </div>
  )
}
