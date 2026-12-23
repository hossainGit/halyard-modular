import * as THREE from 'three'
import type { SynthModule } from '../data/modules'
import { PANEL_TALL_HP } from '../components/Faceplate'

export interface Palette {
  paper: string
  paper2: string
  paper3: string
  print: string
  printInk: string
  ink: string
  ink2: string
  red: string
  yellow: string
  blue: string
}

export function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement)
  const v = (n: string) => cs.getPropertyValue(n).trim()
  return {
    paper: v('--paper'),
    paper2: v('--paper-2'),
    paper3: v('--paper-3'),
    print: v('--print'),
    printInk: v('--print-ink'),
    ink: v('--ink'),
    ink2: v('--ink-2'),
    red: v('--red'),
    yellow: v('--yellow'),
    blue: v('--blue'),
  }
}

const PX = 40 // texture pixels per HP

function texture(canvas: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  return t
}

/** Paint a faceplate the same way the SVG <Faceplate> draws it. `m` null draws a blank panel. */
export function faceplateTexture(m: SynthModule | null, hp: number, c: Palette) {
  const W = hp * PX
  const H = Math.round(PANEL_TALL_HP * PX)
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d')!
  const s = PX
  const lw = 4.5
  g.fillStyle = c.paper2
  g.fillRect(0, 0, W, H)
  g.lineWidth = lw
  g.strokeStyle = c.ink
  g.strokeRect(lw / 2, lw / 2, W - lw, H - lw)

  const ellipse = (x: number, y: number) => {
    g.beginPath()
    g.ellipse(x * s, y * s, 0.42 * s, 0.28 * s, 0, 0, Math.PI * 2)
    g.fillStyle = c.paper
    g.fill()
    g.stroke()
  }
  ellipse(0.75, 0.7)
  ellipse(hp - 0.75, PANEL_TALL_HP - 0.7)

  if (!m) return texture(canvas)

  const text = (str: string, x: number, y: number, size: number, color: string, font: 'mono' | 'display' = 'mono') => {
    g.fillStyle = color
    g.textAlign = 'center'
    g.textBaseline = 'alphabetic'
    if (font === 'display') {
      g.font = `800 ${size * s}px "Archivo Variable", Archivo, sans-serif`
      ;(g as CanvasRenderingContext2D & { fontStretch?: string }).fontStretch = 'expanded'
    } else {
      g.font = `400 ${size * s}px "B612 Mono", monospace`
      ;(g as CanvasRenderingContext2D & { fontStretch?: string }).fontStretch = 'normal'
    }
    g.fillText(str, x * s, y * s)
  }
  const circle = (x: number, y: number, r: number, fill: string | null, stroke: string | null) => {
    g.beginPath()
    g.arc(x * s, y * s, r * s, 0, Math.PI * 2)
    if (fill) {
      g.fillStyle = fill
      g.fill()
    }
    if (stroke) {
      g.strokeStyle = stroke
      g.stroke()
    }
  }

  // fit the name to the panel: measure at 1 HP, then scale
  text('', 0, 0, 1, c.ink, 'display')
  const measured = g.measureText(m.name.toUpperCase()).width / s
  const nameSize = Math.min(1.5, (hp - 0.9) / measured)
  text(m.name.toUpperCase(), hp / 2, 2.5, nameSize, c.ink, 'display')
  g.strokeStyle = c.print
  g.beginPath()
  g.moveTo(0.6 * s, 3.3 * s)
  g.lineTo((hp - 0.6) * s, 3.3 * s)
  g.stroke()

  for (const ctl of m.controls) {
    const x = ctl.x * hp
    const y = ctl.y * PANEL_TALL_HP
    if (ctl.kind === 'led') {
      circle(x, y, 0.34, c.paper, c.ink)
    } else if (ctl.kind === 'switch') {
      g.fillStyle = c.paper
      g.fillRect((x - 0.9) * s, (y - 0.45) * s, 1.8 * s, 0.9 * s)
      g.strokeStyle = c.ink
      g.strokeRect((x - 0.9) * s, (y - 0.45) * s, 1.8 * s, 0.9 * s)
      text(ctl.label, x, y + 1.5, 0.62, c.ink2)
    } else {
      const r = ctl.kind === 'knob' ? 1.5 : 0.95
      circle(x, y, r, c.paper, c.ink)
      if (ctl.label) text(ctl.label, x, ctl.kind === 'knob' ? y + r + 0.95 : y - r - 0.45, 0.62, c.ink2)
    }
  }

  for (const j of m.jacks) {
    const x = j.x * hp
    const y = j.y * PANEL_TALL_HP
    if (j.dir === 'out') {
      g.fillStyle = c.ink
      g.fillRect((x - 1.15) * s, (y - 2.15) * s, 2.3 * s, 3.35 * s)
    }
    text(j.label, x, y - 1.2, 0.56, j.dir === 'out' ? c.paper : c.ink2)
    circle(x, y, 0.72, c.paper, j.dir === 'out' ? c.paper : c.ink)
  }
  text(`${m.hp}HP`, hp / 2, PANEL_TALL_HP - 0.55, 0.5, c.ink2)
  return texture(canvas)
}

/** Pad grid: one tile is 4 HP square with a line every HP. */
export function gridTexture(c: Palette) {
  const N = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = N
  const g = canvas.getContext('2d')!
  g.fillStyle = c.paper
  g.fillRect(0, 0, N, N)
  g.strokeStyle = c.print
  for (let i = 0; i < 4; i++) {
    const p = (i * N) / 4
    g.globalAlpha = i === 0 ? 0.55 : 0.22
    g.lineWidth = i === 0 ? 3 : 2
    g.beginPath()
    g.moveTo(p + 0.5, 0)
    g.lineTo(p + 0.5, N)
    g.moveTo(0, p + 0.5)
    g.lineTo(N, p + 0.5)
    g.stroke()
  }
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 16
  return t
}

/** The printed title block in the sheet's corner. */
export function titleBlockTexture(c: Palette) {
  const canvas = document.createElement('canvas')
  canvas.width = 720
  canvas.height = 216
  const g = canvas.getContext('2d')!
  g.strokeStyle = c.print
  g.lineWidth = 3
  g.strokeRect(2, 2, 716, 212)
  g.beginPath()
  g.moveTo(2, 72)
  g.lineTo(718, 72)
  g.moveTo(2, 144)
  g.lineTo(718, 144)
  g.moveTo(220, 2)
  g.lineTo(220, 214)
  g.stroke()
  g.fillStyle = c.printInk
  g.font = '400 30px "B612 Mono", monospace'
  g.textBaseline = 'middle'
  const rows: [string, string][] = [
    ['SHEET', 'Halyard patch sheet'],
    ['CASE', 'Skiff 84, 84 HP'],
    ['PATCH', 'First light, 112 BPM'],
  ]
  rows.forEach(([k, v], i) => {
    g.fillText(k, 24, 38 + i * 72)
    g.fillText(v, 244, 38 + i * 72)
  })
  return texture(canvas)
}
