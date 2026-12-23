import { memo } from 'react'
import { INK, type SignalType, type SynthModule } from '../data/modules'

export const PANEL_TALL_HP = 25.3 // 3U panel height in HP units

interface Props {
  module: SynthModule
  /** rendered width per HP in px; height follows */
  unit?: number
  height?: number | string
  active?: string | null
  onActive?: (id: string | null) => void
  patched?: Record<string, SignalType>
  lit?: number // gantry LED index
  values?: Record<string, number>
  className?: string
  title?: string
  interactive?: boolean
  /** stretch to the box exactly (rack slots); default keeps proportions */
  stretch?: boolean
}

const hash = (s: string) => {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997
  return (h % 100) / 100
}

function FaceplateBase({ module: m, unit, height, active, onActive, patched, lit = -1, values, className, title, interactive, stretch }: Props) {
  const W = m.hp
  const H = PANEL_TALL_HP
  // Archivo at wdth 112, heavy caps: about 0.86 em per character
  const nameSize = Math.min(1.5, (W - 0.9) / (m.name.length * 0.86))
  const style = height !== undefined ? { height, width: 'auto' } : unit ? { width: W * unit, height: H * unit } : undefined
  const stroke = { vectorEffect: 'non-scaling-stroke' as const, strokeWidth: 1.5 }
  const hoverProps = (id: string) =>
    interactive
      ? {
          onPointerEnter: () => onActive?.(id),
          onPointerLeave: () => onActive?.(null),
          style: { cursor: 'help' },
        }
      : {}

  return (
    <svg
      className={className}
      viewBox={`-0.1 -0.1 ${W + 0.2} ${H + 0.2}`}
      preserveAspectRatio={stretch ? "none" : undefined}
      style={style}
      role="img"
      aria-label={title ?? `${m.name} faceplate, ${m.hp} HP`}
    >
      <rect x={0} y={0} width={W} height={H} fill="var(--paper-2)" stroke="var(--ink)" {...stroke} />
      {/* mounting holes */}
      {[
        [0.75, 0.7],
        [W - 0.75, H - 0.7],
      ].map(([x, y]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={0.42} ry={0.28} fill="var(--paper)" stroke="var(--ink)" {...stroke} />
      ))}
      <text
        x={W / 2}
        y={2.5}
        textAnchor="middle"
        fontFamily="var(--font-display)"
        fontWeight={800}
        fontSize={nameSize}
        fill="var(--ink)"
        style={{ fontVariationSettings: "'wdth' 112", letterSpacing: '0.02em' }}
      >
        {m.name.toUpperCase()}
      </text>
      <line x1={0.6} x2={W - 0.6} y1={3.3} y2={3.3} stroke="var(--print)" {...stroke} />

      {m.controls.map((c, idx) => {
        const cx = c.x * W
        const cy = c.y * H
        const isActive = active === c.id
        if (c.kind === 'led') {
          const ledOn = lit === idx - 8
          return (
            <g key={c.id} {...hoverProps(c.id)}>
              <circle cx={cx} cy={cy} r={0.34} fill={ledOn ? 'var(--red)' : 'var(--paper)'} stroke="var(--ink)" {...stroke} />
            </g>
          )
        }
        if (c.kind === 'switch') {
          return (
            <g key={c.id} {...hoverProps(c.id)}>
              {isActive && <rect x={cx - 1.6} y={cy - 1.2} width={3.2} height={3.2} fill="none" stroke="var(--blue)" {...stroke} />}
              <rect x={cx - 0.9} y={cy - 0.45} width={1.8} height={0.9} fill="var(--paper)" stroke="var(--ink)" {...stroke} />
              <line x1={cx - 0.25} x2={cx + 0.45} y1={cy} y2={cy} stroke="var(--ink)" {...stroke} />
              <text x={cx} y={cy + 1.5} textAnchor="middle" fontFamily="var(--font-mono)" fontSize={0.62} fill="var(--ink-2)">
                {c.label}
              </text>
            </g>
          )
        }
        const r = c.kind === 'knob' ? 1.5 : 0.95
        const v = values?.[c.id] ?? 0.25 + hash(m.slug + c.id) * 0.5
        const ang = ((-135 + v * 270) * Math.PI) / 180
        return (
          <g key={c.id} {...hoverProps(c.id)}>
            {isActive && <circle cx={cx} cy={cy} r={r + 0.55} fill="none" stroke="var(--blue)" {...stroke} />}
            <circle cx={cx} cy={cy} r={r} fill="var(--paper)" stroke="var(--ink)" {...stroke} />
            <circle cx={cx} cy={cy} r={r * 0.68} fill="none" stroke="var(--ink)" {...stroke} />
            <line
              x1={cx + Math.sin(ang) * r * 0.2}
              y1={cy - Math.cos(ang) * r * 0.2}
              x2={cx + Math.sin(ang) * r * 0.92}
              y2={cy - Math.cos(ang) * r * 0.92}
              stroke="var(--ink)"
              {...stroke}
            />
            {c.label && (
              <text
                x={cx}
                y={c.kind === 'knob' ? cy + r + 0.95 : cy - r - 0.45}
                textAnchor="middle"
                fontFamily="var(--font-mono)"
                fontSize={0.62}
                fill="var(--ink-2)"
              >
                {c.label}
              </text>
            )}
          </g>
        )
      })}

      {m.jacks.map((j) => {
        const cx = j.x * W
        const cy = j.y * H
        const isActive = active === j.id
        const ink = patched?.[j.id]
        return (
          <g key={j.id} {...hoverProps(j.id)}>
            {j.dir === 'out' ? (
              <rect x={cx - 1.15} y={cy - 2.15} width={2.3} height={3.35} fill="var(--ink)" stroke="var(--ink)" {...stroke} />
            ) : null}
            <text
              x={cx}
              y={cy - 1.2}
              textAnchor="middle"
              fontFamily="var(--font-mono)"
              fontSize={0.56}
              fill={j.dir === 'out' ? 'var(--paper)' : 'var(--ink-2)'}
            >
              {j.label}
            </text>
            {isActive && <circle cx={cx} cy={cy} r={1.15} fill="none" stroke="var(--blue)" {...stroke} />}
            <circle cx={cx} cy={cy} r={0.72} fill="var(--paper)" stroke={j.dir === 'out' ? 'var(--paper)' : 'var(--ink)'} {...stroke} />
            <circle cx={cx} cy={cy} r={0.38} fill={ink ? INK[ink] : 'var(--ink)'} />
          </g>
        )
      })}
      <text x={W / 2} y={H - 0.55} textAnchor="middle" fontFamily="var(--font-mono)" fontSize={0.5} fill="var(--ink-2)">
        {m.hp}HP
      </text>
    </svg>
  )
}

export const Faceplate = memo(FaceplateBase)
