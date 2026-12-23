import { MODULE_BY_SLUG, type Jack, type SignalType } from '../data/modules'
import type { Routing } from './engine'

export interface Cable {
  id: string
  from: string // "slug.jackId", always an output
  to: string // "slug.jackId", always an input
}

export const jackOf = (key: string): Jack | undefined => {
  const [slug, id] = key.split('.')
  return MODULE_BY_SLUG[slug]?.jacks.find((j) => j.id === id)
}

export const typeOf = (key: string): SignalType => jackOf(key)?.type ?? 'audio'

export const labelOf = (key: string) => {
  const [slug] = key.split('.')
  return `${MODULE_BY_SLUG[slug]?.name.toUpperCase() ?? slug} ${jackOf(key)?.label ?? ''}`
}

export const HERO_PRESET: Cable[] = [
  { id: 'c1', from: 'bight.clk', to: 'gantry.clk' },
  { id: 'c2', from: 'gantry.pitch', to: 'bowline.voct' },
  { id: 'c3', from: 'gantry.gate', to: 'hitch.trig' },
  { id: 'c4', from: 'hitch.out', to: 'sheave.cv' },
  { id: 'c5', from: 'bowline.out', to: 'sheave.in' },
  { id: 'c6', from: 'sheave.out', to: 'cleat.in' },
  { id: 'c7', from: 'hitch.out', to: 'cleat.cv' },
]

/** The cable the hero asks the visitor to patch. */
export const HERO_GOAL = { from: 'cleat.out', to: 'fairlead.in' }

export type Validation = { ok: true; from: string; to: string } | { ok: false; reason: string }

export function validate(a: string, b: string, cables: Cable[]): Validation {
  if (a === b) return { ok: false, reason: 'Pick a different jack.' }
  const ja = jackOf(a)
  const jb = jackOf(b)
  if (!ja || !jb) return { ok: false, reason: 'That is not a jack.' }
  if (ja.dir === jb.dir) {
    return { ok: false, reason: ja.dir === 'out' ? 'Two outputs would fight. Patch an output to an input.' : 'Inputs only listen. Patch an output to an input.' }
  }
  const from = ja.dir === 'out' ? a : b
  const to = ja.dir === 'out' ? b : a
  if (cables.some((c) => c.to === to)) return { ok: false, reason: `${labelOf(to)} already has a cable.` }
  return { ok: true, from, to }
}

export interface PatchStatus {
  state: 'sounding' | 'silent' | 'fault'
  message: string
  routing: Routing
  path: string[] // module slugs the audio passes through
}

const has = (cables: Cable[], from: string, to: string) => cables.some((c) => c.from === from && c.to === to)

/** Follow the cables from Bowline's output and decide what the case does. */
export function evaluate(cables: Cable[]): PatchStatus {
  const clock = has(cables, 'bight.clk', 'gantry.clk')
  const pitchSeq = clock && has(cables, 'gantry.pitch', 'bowline.voct')
  const envFires = clock && has(cables, 'gantry.gate', 'hitch.trig')

  const path: string[] = []
  let out = false
  const frontier = ['bowline.out']
  const seen = new Set<string>()
  while (frontier.length) {
    const src = frontier.shift()!
    if (seen.has(src)) continue
    seen.add(src)
    for (const c of cables.filter((x) => x.from === src)) {
      if (typeOf(c.to) !== 'audio') continue
      const [slug, jid] = c.to.split('.')
      if (slug === 'fairlead' && jid === 'in') {
        out = true
        continue
      }
      if (!path.includes(slug)) path.push(slug)
      const mod = MODULE_BY_SLUG[slug]
      mod?.jacks.filter((j) => j.dir === 'out' && j.type === 'audio').forEach((j) => frontier.push(`${slug}.${j.id}`))
    }
  }

  const filter = path.includes('sheave')
  const filterEnv = filter && envFires && cables.some((c) => c.to === 'sheave.cv' && c.from === 'hitch.out')
  let vca: Routing['vca'] = 'bypass'
  if (path.includes('cleat')) {
    const cv = cables.find((c) => c.to === 'cleat.cv')
    if (!cv) vca = 'open'
    else if (cv.from === 'hitch.out' && envFires) vca = 'env'
    else vca = 'closed'
  }
  const delay = path.includes('spool')
  const routing: Routing = { clock, pitchSeq, envFires, filter, filterEnv, vca, delay, out }

  let state: PatchStatus['state'] = 'silent'
  let message = 'Patch CLEAT OUT to FAIRLEAD IN to hear the case.'
  if (out && vca === 'closed') {
    state = 'fault'
    message = 'Signal reaches the output, but the VCA has no envelope opening it.'
  } else if (out) {
    state = 'sounding'
    message = !clock
      ? 'Sounding: a drone. Patch BIGHT CLK to GANTRY CLK to start the sequence.'
      : delay
        ? 'Sounding, through the delay.'
        : 'Sounding. Try routing through SPOOL for echoes.'
  } else if (!cables.some((c) => c.from === 'bowline.out')) {
    message = 'BOWLINE OUT is the sound source. Start a cable there.'
  }
  return { state, message, routing, path }
}
