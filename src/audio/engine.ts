// One shared Web Audio voice. Pages change its params and routing; the voice never
// starts making sound until a user gesture calls ensure().

export interface VoiceParams {
  wave: OscillatorType
  sub: number // 0..1
  cutoff: number // 0..1
  res: number // 0..1
  envAmt: number // 0..1
  attack: number // 0..1
  decay: number // 0..1
  time: number // 0..1
  repeats: number // 0..1
  mix: number // 0..1
  volume: number // 0..1
  tempo: number // bpm
  steps: number[] // 8 scale indices, 0..9
  gates: boolean[] // 8
}

export interface Routing {
  clock: boolean
  pitchSeq: boolean
  envFires: boolean
  filter: boolean
  filterEnv: boolean
  vca: 'env' | 'open' | 'closed' | 'bypass'
  delay: boolean
  out: boolean
}

export const FULL_ROUTING: Routing = {
  clock: true,
  pitchSeq: true,
  envFires: true,
  filter: true,
  filterEnv: true,
  vca: 'env',
  delay: true,
  out: true,
}

export const DEFAULT_PARAMS: VoiceParams = {
  wave: 'sawtooth',
  sub: 0.35,
  cutoff: 0.42,
  res: 0.35,
  envAmt: 0.55,
  attack: 0.02,
  decay: 0.32,
  time: 0.36,
  repeats: 0.38,
  mix: 0.28,
  volume: 0.7,
  tempo: 112,
  steps: [0, 3, 5, 2, 7, 5, 3, 9],
  gates: [true, true, false, true, true, false, true, true],
}

const SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22] // minor pentatonic, two octaves
const ROOT = 110

export const stepFreq = (idx: number, transpose = 0) => ROOT * Math.pow(2, (SCALE[Math.max(0, Math.min(9, idx))] + transpose) / 12)
const expMap = (v: number, lo: number, hi: number) => lo * Math.pow(hi / lo, v)

type StepListener = (step: number) => void

class Engine {
  ctx: AudioContext | null = null
  params: VoiceParams = { ...DEFAULT_PARAMS, steps: [...DEFAULT_PARAMS.steps], gates: [...DEFAULT_PARAMS.gates] }
  routing: Routing = { ...FULL_ROUTING, out: false }
  muted = false
  running = false

  private osc!: OscillatorNode
  private subOsc!: OscillatorNode
  private subGain!: GainNode
  private filter!: BiquadFilterNode
  private vca!: GainNode
  private delay!: DelayNode
  private delayTone!: BiquadFilterNode
  private feedback!: GainNode
  private wet!: GainNode
  private outGate!: GainNode
  private master!: GainNode
  analyser!: AnalyserNode

  private timer: number | null = null
  private nextTime = 0
  private step = 0
  private listeners = new Set<StepListener>()

  /** Create or resume the context. Call from a user gesture. */
  async ensure() {
    if (!this.ctx) this.build()
    if (this.ctx!.state !== 'running') await this.ctx!.resume()
    return this.ctx!
  }

  get ready() {
    return !!this.ctx && this.ctx.state === 'running'
  }

  private build() {
    const ctx = new AudioContext()
    this.ctx = ctx
    this.osc = ctx.createOscillator()
    this.subOsc = ctx.createOscillator()
    this.subOsc.type = 'square'
    this.subGain = ctx.createGain()
    const mix = ctx.createGain()
    mix.gain.value = 0.32
    this.filter = ctx.createBiquadFilter()
    this.filter.type = 'lowpass'
    this.vca = ctx.createGain()
    this.vca.gain.value = 0
    this.delay = ctx.createDelay(2)
    this.delayTone = ctx.createBiquadFilter()
    this.delayTone.type = 'lowpass'
    this.delayTone.frequency.value = 3200
    this.feedback = ctx.createGain()
    this.wet = ctx.createGain()
    this.outGate = ctx.createGain()
    this.outGate.gain.value = 0
    this.master = ctx.createGain()
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -10
    limiter.ratio.value = 12
    this.analyser = ctx.createAnalyser()
    this.analyser.fftSize = 2048

    this.osc.connect(mix)
    this.subOsc.connect(this.subGain).connect(mix)
    mix.connect(this.filter).connect(this.vca)
    this.vca.connect(this.outGate)
    this.vca.connect(this.delay)
    this.delay.connect(this.delayTone).connect(this.feedback).connect(this.delay)
    this.delayTone.connect(this.wet).connect(this.outGate)
    this.outGate.connect(this.master).connect(limiter).connect(this.analyser).connect(ctx.destination)

    this.osc.start()
    this.subOsc.start()
    this.apply()
  }

  /** Push params and routing into the graph. Cheap; safe to call often. */
  apply() {
    const ctx = this.ctx
    if (!ctx) return
    const t = ctx.currentTime
    const p = this.params
    const r = this.routing
    this.osc.type = p.wave
    this.subGain.gain.setTargetAtTime(p.sub * 0.8, t, 0.02)
    if (!r.pitchSeq) this.setFreq(ROOT, t)
    if (r.filter) {
      this.filter.frequency.setTargetAtTime(expMap(p.cutoff, 60, 12000), t, 0.02)
      this.filter.Q.setTargetAtTime(0.5 + p.res * 16, t, 0.02)
    } else {
      this.filter.frequency.setTargetAtTime(20000, t, 0.02)
      this.filter.Q.setTargetAtTime(0.0001, t, 0.02)
    }
    const vcaHold = r.vca === 'open' || r.vca === 'bypass' ? 0.5 : 0
    if (r.vca !== 'env' || !r.envFires) this.vca.gain.setTargetAtTime(vcaHold, t, 0.03)
    this.delay.delayTime.setTargetAtTime(expMap(p.time, 0.05, 1.2), t, 0.12)
    this.feedback.gain.setTargetAtTime(p.repeats * 0.82, t, 0.05)
    this.wet.gain.setTargetAtTime(r.delay ? p.mix : 0, t, 0.05)
    this.outGate.gain.setTargetAtTime(r.out && !this.muted ? 1 : 0, t, 0.04)
    this.master.gain.setTargetAtTime(p.volume * 0.9, t, 0.03)
  }

  setParams(next: Partial<VoiceParams>) {
    this.params = { ...this.params, ...next }
    this.apply()
  }

  setRouting(next: Routing) {
    this.routing = next
    this.apply()
  }

  setMuted(m: boolean) {
    this.muted = m
    this.apply()
  }

  private setFreq(f: number, at: number) {
    this.osc.frequency.setTargetAtTime(f, at, 0.004)
    this.subOsc.frequency.setTargetAtTime(f / 2, at, 0.004)
  }

  /** Fire both envelopes at time `at`. */
  private trigger(at: number, accent = 1) {
    const p = this.params
    const r = this.routing
    const atk = expMap(p.attack, 0.001, 1.2)
    const dec = expMap(p.decay, 0.04, 2.5)
    if (r.vca === 'env') {
      const g = this.vca.gain
      g.cancelScheduledValues(at)
      g.setValueAtTime(g.value, at)
      g.linearRampToValueAtTime(0.9 * accent, at + atk)
      g.setTargetAtTime(0, at + atk, dec / 4)
    }
    if (r.filter && r.filterEnv) {
      const base = expMap(p.cutoff, 60, 12000)
      const peak = Math.min(16000, base * (1 + p.envAmt * 14))
      const f = this.filter.frequency
      f.cancelScheduledValues(at)
      f.setValueAtTime(base, at)
      f.exponentialRampToValueAtTime(peak, at + Math.max(0.004, atk))
      f.setTargetAtTime(base, at + atk, dec / 3)
    }
  }

  /** Play one note now (keyboard, demo buttons). */
  note(semitones: number, accent = 1) {
    const ctx = this.ctx
    if (!ctx) return
    const at = ctx.currentTime + 0.005
    this.setFreq(ROOT * Math.pow(2, semitones / 12), at)
    const prev = this.routing
    if (prev.vca !== 'env') this.routing = { ...prev, vca: 'env' }
    this.trigger(at, accent)
    this.routing = prev
  }

  onStep(fn: StepListener) {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  start() {
    if (!this.ctx || this.running) return
    this.running = true
    this.step = 0
    this.nextTime = this.ctx.currentTime + 0.06
    const tick = () => {
      const ctx = this.ctx!
      while (this.nextTime < ctx.currentTime + 0.12) {
        this.schedule(this.step, this.nextTime)
        this.nextTime += 60 / this.params.tempo / 2
        this.step = (this.step + 1) % 8
      }
    }
    tick()
    this.timer = window.setInterval(tick, 25)
  }

  stop() {
    this.running = false
    if (this.timer !== null) window.clearInterval(this.timer)
    this.timer = null
    this.listeners.forEach((l) => l(-1))
  }

  private schedule(step: number, at: number) {
    const r = this.routing
    if (!r.clock) return
    const p = this.params
    if (r.pitchSeq) this.setFreq(stepFreq(p.steps[step]), at)
    if (r.envFires && p.gates[step]) this.trigger(at, step % 4 === 0 ? 1 : 0.8)
    const delayMs = Math.max(0, (at - this.ctx!.currentTime) * 1000)
    window.setTimeout(() => {
      if (this.running) this.listeners.forEach((l) => l(step))
    }, delayMs)
  }

  private buf: Float32Array<ArrayBuffer> | null = null
  /** RMS level of the output, 0..1 */
  level() {
    if (!this.ctx || !this.analyser) return 0
    if (!this.buf) this.buf = new Float32Array(this.analyser.fftSize)
    this.analyser.getFloatTimeDomainData(this.buf)
    let s = 0
    for (let i = 0; i < this.buf.length; i++) s += this.buf[i] * this.buf[i]
    return Math.min(1, Math.sqrt(s / this.buf.length) * 5)
  }

  waveform(target: Float32Array<ArrayBuffer>) {
    if (!this.analyser) return false
    this.analyser.getFloatTimeDomainData(target)
    return true
  }
}

export const engine = new Engine()
