import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

interface Props {
  label: string
  value: number // 0..1
  onChange: (v: number) => void
  format?: (v: number) => string
  size?: 'lg' | 'sm'
  defaultValue?: number
  /** kept for call-site readability; ticks are always pen ink so signal inks keep their meaning */
  ink?: 'red' | 'yellow' | 'blue'
}

/** Rotary control: drag vertically, arrows or PageUp/PageDown, Home/End, double-click to reset. */
export function Knob({ label, value, onChange, format, size = 'sm', defaultValue = 0.5 }: Props) {
  const [dragging, setDragging] = useState(false)
  const start = useRef<{ y: number; v: number } | null>(null)
  const r = size === 'lg' ? 30 : 21
  const box = r * 2 + 16
  const clamp = (v: number) => Math.max(0, Math.min(1, v))
  const ang = -135 + value * 270
  const rad = (ang * Math.PI) / 180

  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      start.current = { y: e.clientY, v: value }
      setDragging(true)
    },
    [value],
  )
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!start.current) return
    const fine = e.shiftKey ? 0.25 : 1
    onChange(clamp(start.current.v + ((start.current.y - e.clientY) / 180) * fine))
  }
  const end = () => {
    start.current = null
    setDragging(false)
  }
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 0.01 : 0.05
    const map: Record<string, number> = {
      ArrowUp: value + step,
      ArrowRight: value + step,
      ArrowDown: value - step,
      ArrowLeft: value - step,
      PageUp: value + 0.2,
      PageDown: value - 0.2,
      Home: 0,
      End: 1,
    }
    if (e.key in map) {
      e.preventDefault()
      onChange(clamp(map[e.key]))
    }
  }

  // tick arc: 11 ticks across the travel
  const ticks = Array.from({ length: 11 }, (_, i) => {
    const a = ((-135 + i * 27) * Math.PI) / 180
    return { x1: Math.sin(a) * (r + 3), y1: -Math.cos(a) * (r + 3), x2: Math.sin(a) * (r + 7), y2: -Math.cos(a) * (r + 7), on: i / 10 <= value + 0.001 }
  })

  return (
    <div className={`knob knob--${size}`} data-active={dragging || undefined}>
      <div
        className="knob__dial"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)}
        aria-valuetext={format ? format(value) : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={end}
        onPointerCancel={end}
        onKeyDown={onKey}
        onDoubleClick={() => onChange(defaultValue)}
      >
        <svg width={box} height={box} viewBox={`${-box / 2} ${-box / 2} ${box} ${box}`} aria-hidden>
          {ticks.map(({ on, ...pos }, i) => (
            <line key={i} {...pos} stroke={on ? 'var(--ink)' : 'var(--print)'} strokeWidth={1.5} />
          ))}
          <circle r={r} fill="var(--paper)" stroke="var(--ink)" strokeWidth={1.5} />
          <circle r={r * 0.66} fill="none" stroke="var(--ink)" strokeWidth={1.5} />
          <line x1={Math.sin(rad) * r * 0.2} y1={-Math.cos(rad) * r * 0.2} x2={Math.sin(rad) * r * 0.9} y2={-Math.cos(rad) * r * 0.9} stroke="var(--ink)" strokeWidth={1.5} />
        </svg>
      </div>
      <span className="knob__label mono">{label}</span>
      <span className="knob__value mono" aria-hidden>
        {format ? format(value) : Math.round(value * 100)}
      </span>
    </div>
  )
}
