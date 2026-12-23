// All instruments, prices and specs below are fictional demo content for a design concept.

export type SignalType = 'audio' | 'cv' | 'gate'
export type JackDir = 'in' | 'out'

export interface Jack {
  id: string
  label: string
  type: SignalType
  dir: JackDir
  /** normalized faceplate position, 0..1 from left / top */
  x: number
  y: number
  help: string
}

export interface Control {
  id: string
  label: string
  kind: 'knob' | 'knob-sm' | 'led' | 'switch'
  x: number
  y: number
  help: string
}

export type ModuleGroup = 'Sound source' | 'Filter' | 'Sequencing' | 'Modulation' | 'Dynamics' | 'Effects' | 'Utility'

export interface SynthModule {
  slug: string
  name: string
  kind: string
  group: ModuleGroup
  hp: number
  depthMm: number
  power: { p12: number; n12: number }
  price: number
  line: string
  description: string
  controls: Control[]
  jacks: Jack[]
}

const steps = Array.from({ length: 8 }, (_, i) => i)

export const MODULES: SynthModule[] = [
  {
    slug: 'bowline',
    name: 'Bowline',
    kind: 'Complex oscillator',
    group: 'Sound source',
    hp: 12,
    depthMm: 34,
    power: { p12: 90, n12: 30 },
    price: 339,
    line: 'A saw core with a wavefolder that stays musical at every setting.',
    description:
      'Bowline is a single analog-modelled core with a sub octave and a three-stage wavefolder. Timbre sweeps from a round triangle to a bright, folded edge without the harsh corner most folders hit at the top of their range.',
    controls: [
      { id: 'tune', label: 'TUNE', kind: 'knob', x: 0.3, y: 0.25, help: 'Coarse pitch over seven octaves.' },
      { id: 'timbre', label: 'TIMBRE', kind: 'knob', x: 0.72, y: 0.25, help: 'Wavefolder depth. Fully left is a clean triangle.' },
      { id: 'fm', label: 'FM', kind: 'knob-sm', x: 0.3, y: 0.5, help: 'Attenuator for the FM input.' },
      { id: 'fold', label: 'SUB', kind: 'knob-sm', x: 0.72, y: 0.5, help: 'Level of the square sub one octave down.' },
    ],
    jacks: [
      { id: 'voct', label: 'V/OCT', type: 'cv', dir: 'in', x: 0.2, y: 0.8, help: 'Pitch input, one volt per octave.' },
      { id: 'fm', label: 'FM', type: 'cv', dir: 'in', x: 0.5, y: 0.8, help: 'Linear through-zero FM.' },
      { id: 'out', label: 'OUT', type: 'audio', dir: 'out', x: 0.8, y: 0.8, help: 'Main audio output.' },
    ],
  },
  {
    slug: 'sheave',
    name: 'Sheave',
    kind: 'Lowpass filter',
    group: 'Filter',
    hp: 8,
    depthMm: 28,
    power: { p12: 55, n12: 45 },
    price: 239,
    line: 'Four-pole lowpass that keeps its bass when you push resonance.',
    description:
      'Sheave is a four-pole ladder-style lowpass with bass compensation, so turning up resonance never thins the bottom of the patch. The CV input is pre-attenuated for envelopes.',
    controls: [
      { id: 'cutoff', label: 'CUTOFF', kind: 'knob', x: 0.5, y: 0.25, help: 'Filter frequency, 20 Hz to 18 kHz.' },
      { id: 'res', label: 'RES', kind: 'knob-sm', x: 0.28, y: 0.48, help: 'Resonance. Self-oscillates past three o’clock.' },
      { id: 'amt', label: 'CV AMT', kind: 'knob-sm', x: 0.72, y: 0.48, help: 'How far the CV input moves the cutoff.' },
    ],
    jacks: [
      { id: 'in', label: 'IN', type: 'audio', dir: 'in', x: 0.28, y: 0.7, help: 'Audio to be filtered.' },
      { id: 'cv', label: 'CV', type: 'cv', dir: 'in', x: 0.72, y: 0.7, help: 'Cutoff modulation, usually an envelope.' },
      { id: 'out', label: 'OUT', type: 'audio', dir: 'out', x: 0.5, y: 0.87, help: 'Filtered audio.' },
    ],
  },
  {
    slug: 'gantry',
    name: 'Gantry',
    kind: 'Eight-step sequencer',
    group: 'Sequencing',
    hp: 20,
    depthMm: 30,
    power: { p12: 120, n12: 20 },
    price: 459,
    line: 'Eight steps, eight knobs, one gate per step. Nothing hidden in menus.',
    description:
      'Gantry is a hands-on eight-step sequencer. Every step has a pitch knob and an LED, and every function sits on the panel. It quantizes to a scale chosen by a single switch, so a careless twist stays in key.',
    controls: [
      ...steps.map((i) => ({
        id: `s${i + 1}`,
        label: `${i + 1}`,
        kind: 'knob-sm' as const,
        x: 0.1 + i * 0.114,
        y: 0.3,
        help: `Pitch of step ${i + 1}.`,
      })),
      ...steps.map((i) => ({
        id: `l${i + 1}`,
        label: '',
        kind: 'led' as const,
        x: 0.1 + i * 0.114,
        y: 0.44,
        help: `Lights while step ${i + 1} plays.`,
      })),
      { id: 'scale', label: 'SCALE', kind: 'switch', x: 0.5, y: 0.6, help: 'Quantizer: chromatic, minor, pentatonic.' },
    ],
    jacks: [
      { id: 'clk', label: 'CLK', type: 'gate', dir: 'in', x: 0.14, y: 0.82, help: 'Advances one step per pulse.' },
      { id: 'rst', label: 'RST', type: 'gate', dir: 'in', x: 0.36, y: 0.82, help: 'Returns to step one.' },
      { id: 'gate', label: 'GATE', type: 'gate', dir: 'out', x: 0.64, y: 0.82, help: 'A gate on every active step.' },
      { id: 'pitch', label: 'PITCH', type: 'cv', dir: 'out', x: 0.86, y: 0.82, help: 'Quantized pitch CV.' },
    ],
  },
  {
    slug: 'hitch',
    name: 'Hitch',
    kind: 'Decay envelope',
    group: 'Modulation',
    hp: 6,
    depthMm: 22,
    power: { p12: 35, n12: 10 },
    price: 179,
    line: 'Attack and decay, with a curve that suits plucks and swells alike.',
    description:
      'Hitch is an attack-decay envelope with an exponential curve. Short settings give a clean pluck, long ones a slow swell. The output can feed several destinations through stackable cables.',
    controls: [
      { id: 'attack', label: 'ATK', kind: 'knob-sm', x: 0.5, y: 0.24, help: 'Rise time, 1 ms to 4 s.' },
      { id: 'decay', label: 'DEC', kind: 'knob-sm', x: 0.5, y: 0.43, help: 'Fall time, 5 ms to 8 s.' },
    ],
    jacks: [
      { id: 'trig', label: 'TRIG', type: 'gate', dir: 'in', x: 0.5, y: 0.66, help: 'Starts the envelope.' },
      { id: 'out', label: 'OUT', type: 'cv', dir: 'out', x: 0.5, y: 0.85, help: 'Envelope output, 0 to 8 V.' },
    ],
  },
  {
    slug: 'cleat',
    name: 'Cleat',
    kind: 'Linear VCA',
    group: 'Dynamics',
    hp: 8,
    depthMm: 24,
    power: { p12: 30, n12: 30 },
    price: 199,
    line: 'A clean VCA with a bias knob, so it doubles as a mixer stage.',
    description:
      'Cleat is a linear voltage-controlled amplifier. With nothing in the CV jack, the bias knob sets a fixed level, so it works as a gain stage. Patch an envelope in and it shapes each note.',
    controls: [
      { id: 'level', label: 'LEVEL', kind: 'knob', x: 0.5, y: 0.25, help: 'Output level.' },
      { id: 'bias', label: 'BIAS', kind: 'knob-sm', x: 0.5, y: 0.47, help: 'Opens the VCA when no CV is patched.' },
    ],
    jacks: [
      { id: 'in', label: 'IN', type: 'audio', dir: 'in', x: 0.28, y: 0.68, help: 'Audio input.' },
      { id: 'cv', label: 'CV', type: 'cv', dir: 'in', x: 0.72, y: 0.68, help: 'Gain control, usually an envelope.' },
      { id: 'out', label: 'OUT', type: 'audio', dir: 'out', x: 0.5, y: 0.86, help: 'Audio output.' },
    ],
  },
  {
    slug: 'spool',
    name: 'Spool',
    kind: 'Tape-style delay',
    group: 'Effects',
    hp: 14,
    depthMm: 40,
    power: { p12: 150, n12: 40 },
    price: 389,
    line: 'Up to two seconds of delay that wears like tape as repeats pile up.',
    description:
      'Spool models a tape loop: each repeat loses a little top end and wobbles a little more. Wear controls how fast the tape degrades. Time changes glide in pitch, the way a real motor would.',
    controls: [
      { id: 'time', label: 'TIME', kind: 'knob', x: 0.3, y: 0.25, help: 'Delay time, 20 ms to 2 s.' },
      { id: 'repeats', label: 'REPEATS', kind: 'knob', x: 0.72, y: 0.25, help: 'Feedback amount.' },
      { id: 'wear', label: 'WEAR', kind: 'knob-sm', x: 0.3, y: 0.5, help: 'Tone loss and wobble per repeat.' },
      { id: 'mix', label: 'MIX', kind: 'knob-sm', x: 0.72, y: 0.5, help: 'Dry to wet balance.' },
    ],
    jacks: [
      { id: 'in', label: 'IN', type: 'audio', dir: 'in', x: 0.2, y: 0.8, help: 'Audio input.' },
      { id: 'tcv', label: 'TIME', type: 'cv', dir: 'in', x: 0.5, y: 0.8, help: 'Delay time modulation.' },
      { id: 'out', label: 'OUT', type: 'audio', dir: 'out', x: 0.8, y: 0.8, help: 'Mixed output.' },
    ],
  },
  {
    slug: 'bight',
    name: 'Bight',
    kind: 'Clock and mult',
    group: 'Utility',
    hp: 4,
    depthMm: 20,
    power: { p12: 20, n12: 0 },
    price: 119,
    line: 'A steady clock and a buffered mult in four HP.',
    description:
      'Bight is the small module every case needs: a tempo clock with a rate knob and a buffered mult that copies one signal to two outputs without loading it down.',
    controls: [{ id: 'rate', label: 'RATE', kind: 'knob-sm', x: 0.5, y: 0.24, help: 'Clock tempo, 30 to 300 BPM.' }],
    jacks: [
      { id: 'clk', label: 'CLK', type: 'gate', dir: 'out', x: 0.5, y: 0.45, help: 'Clock pulses.' },
      { id: 'min', label: 'MULT', type: 'cv', dir: 'in', x: 0.5, y: 0.66, help: 'Signal to copy.' },
      { id: 'mout', label: 'COPY', type: 'cv', dir: 'out', x: 0.5, y: 0.85, help: 'Buffered copy of the mult input.' },
    ],
  },
  {
    slug: 'fairlead',
    name: 'Fairlead',
    kind: 'Output and headphones',
    group: 'Utility',
    hp: 6,
    depthMm: 26,
    power: { p12: 40, n12: 15 },
    price: 159,
    line: 'Line out and a headphone amp, so the case can leave the desk.',
    description:
      'Fairlead brings modular level down to line level and drives headphones directly. A soft limiter keeps a runaway patch from reaching your ears at full volume.',
    controls: [
      { id: 'volume', label: 'VOL', kind: 'knob', x: 0.5, y: 0.24, help: 'Line and headphone level.' },
      { id: 'phones', label: 'PHONES', kind: 'knob-sm', x: 0.5, y: 0.45, help: 'Headphone trim.' },
    ],
    jacks: [
      { id: 'in', label: 'IN', type: 'audio', dir: 'in', x: 0.5, y: 0.66, help: 'Audio from your patch.' },
      { id: 'line', label: 'LINE', type: 'audio', dir: 'out', x: 0.5, y: 0.86, help: 'Line output to a mixer or interface.' },
    ],
  },
]

export const MODULE_BY_SLUG: Record<string, SynthModule> = Object.fromEntries(MODULES.map((m) => [m.slug, m]))

export const GROUPS: ModuleGroup[] = ['Sound source', 'Filter', 'Sequencing', 'Modulation', 'Dynamics', 'Effects', 'Utility']

export interface CaseSize {
  id: string
  hp: number
  psu: number
  price: number
  name: string
}

export const CASES: CaseSize[] = [
  { id: 'case-62', hp: 62, psu: 1000, price: 289, name: 'Skiff 62' },
  { id: 'case-84', hp: 84, psu: 1200, price: 349, name: 'Skiff 84' },
  { id: 'case-104', hp: 104, psu: 1500, price: 429, name: 'Skiff 104' },
]

export const CASE_BY_ID: Record<string, CaseSize> = Object.fromEntries(CASES.map((c) => [c.id, c]))

export const INK: Record<SignalType, string> = { audio: 'var(--red)', cv: 'var(--yellow)', gate: 'var(--blue)' }
export const INK_HEX: Record<SignalType, string> = { audio: '#e5372a', cv: '#f5c400', gate: '#1f4fd6' }

export const euro = (n: number) =>
  new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n)
