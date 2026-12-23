import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import * as THREE from 'three'
import { INK_HEX, MODULE_BY_SLUG, type SignalType, type SynthModule } from '../data/modules'
import { PANEL_TALL_HP } from '../components/Faceplate'
import { engine } from '../audio/engine'
import { labelOf, typeOf, validate, type Cable } from '../audio/patch'
import { faceplateTexture, gridTexture, readPalette, titleBlockTexture, type Palette } from './faceplateTexture'

const U = 0.1 // world units per HP
const D = PANEL_TALL_HP * U // panel height on the sheet (z extent)
const H = 0.42 // case height once lifted
const LAYOUT: (string | number)[] = ['bight', 'gantry', 'bowline', 'hitch', 'sheave', 'cleat', 'spool', 'fairlead', 6]
const CASE_HP = 84
const X0 = (-CASE_HP * U) / 2
const PLUG_H = 0.16

interface Slot {
  key: string
  module: SynthModule | null
  hp: number
  x: number // left edge
}

const SLOTS: Slot[] = (() => {
  let off = 0
  return LAYOUT.map((item, i) => {
    const module = typeof item === 'string' ? MODULE_BY_SLUG[item] : null
    const hp = module ? module.hp : (item as number)
    const slot = { key: module ? module.slug : `blank-${i}`, module, hp, x: X0 + off * U }
    off += hp
    return slot
  })
})()

const JACK_POS: Record<string, THREE.Vector3> = {}
for (const s of SLOTS) {
  s.module?.jacks.forEach((j) => {
    JACK_POS[`${s.module!.slug}.${j.id}`] = new THREE.Vector3(s.x + j.x * s.hp * U, H, -D / 2 + j.y * D)
  })
}

export const jackWorld = (key: string) => JACK_POS[key]

function cableCurve(a: THREE.Vector3, b: THREE.Vector3, bend: number, endLift = PLUG_H) {
  const dist = a.distanceTo(b)
  const lift = 0.16 + Math.min(0.5, dist * 0.09)
  const mid = a.clone().add(b).multiplyScalar(0.5)
  mid.y = Math.max(a.y, b.y) + 0.32 + dist * 0.14
  mid.z += bend
  return new THREE.CatmullRomCurve3(
    [
      a.clone().setY(a.y + PLUG_H),
      a.clone().setY(a.y + PLUG_H + lift),
      mid,
      b.clone().setY(b.y + endLift + lift),
      b.clone().setY(b.y + endLift),
    ],
    false,
    'centripetal',
  )
}

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t))
const clamp01 = (t: number) => Math.max(0, Math.min(1, t))

interface SceneProps {
  cables: Cable[]
  palette: Palette
  reduced: boolean
  onPatch: (from: string, to: string) => void
  onUnpatch: (id: string) => void
  onFault: (jack: string, reason: string) => void
  onHover: (jack: string | null) => void
  onReady: () => void
  hintRef: RefObject<HTMLDivElement | null>
  hintJack: string | null
  tipRef: RefObject<HTMLDivElement | null>
}

/* ---------- static case geometry ---------- */

function Edges({ geometry, color, threshold = 20 }: { geometry: THREE.BufferGeometry; color: string; threshold?: number }) {
  const edges = useMemo(() => new THREE.EdgesGeometry(geometry, threshold), [geometry, threshold])
  useEffect(() => () => edges.dispose(), [edges])
  return (
    <lineSegments geometry={edges}>
      <lineBasicMaterial color={color} />
    </lineSegments>
  )
}

function ModuleBody({ slot, palette }: { slot: Slot; palette: Palette }) {
  const w = slot.hp * U - 0.008
  const geo = useMemo(() => new THREE.BoxGeometry(w, H, D), [w])
  const tex = useMemo(() => faceplateTexture(slot.module, slot.hp, palette), [slot, palette])
  useEffect(() => () => tex.dispose(), [tex])
  const cx = slot.x + (slot.hp * U) / 2
  return (
    <group position={[cx, 0, 0]}>
      <mesh geometry={geo} position={[0, H / 2, 0]}>
        <meshBasicMaterial color={palette.paper3} />
      </mesh>
      <group position={[0, H / 2, 0]}>
        <Edges geometry={geo} color={palette.ink} />
      </group>
      <mesh position={[0, H + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, D]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {slot.module?.controls.map((c) => {
        if (c.kind === 'switch') return null
        const x = (c.x - 0.5) * slot.hp * U
        const z = -D / 2 + c.y * D
        if (c.kind === 'led') return <Led key={c.id} id={`${slot.key}.${c.id}`} x={x} z={z} palette={palette} />
        return <KnobCap key={c.id} big={c.kind === 'knob'} x={x} z={z} palette={palette} seed={slot.key + c.id} />
      })}
    </group>
  )
}

const knobGeo = { big: new THREE.CylinderGeometry(0.15, 0.155, 0.13, 48), small: new THREE.CylinderGeometry(0.094, 0.098, 0.1, 40) }

function KnobCap({ big, x, z, palette, seed }: { big: boolean; x: number; z: number; palette: Palette; seed: string }) {
  const geo = big ? knobGeo.big : knobGeo.small
  const h = big ? 0.13 : 0.1
  const r = big ? 0.15 : 0.094
  let n = 0
  for (const ch of seed) n = (n * 31 + ch.charCodeAt(0)) % 360
  const rot = ((-135 + (n / 360) * 270) * Math.PI) / 180
  return (
    <group position={[x, H + h / 2, z]} rotation={[0, -rot, 0]}>
      <mesh geometry={geo}>
        <meshBasicMaterial color={palette.paper} />
      </mesh>
      <Edges geometry={geo} color={palette.ink} />
      <mesh position={[0, h / 2 + 0.002, -r * 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.014, r * 0.85]} />
        <meshBasicMaterial color={palette.ink} />
      </mesh>
    </group>
  )
}

const ledMats = new Map<string, THREE.MeshBasicMaterial>()
const ledGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.03, 20)

function Led({ id, x, z, palette }: { id: string; x: number; z: number; palette: Palette }) {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: palette.paper }), [palette])
  useEffect(() => {
    ledMats.set(id, mat)
    return () => {
      ledMats.delete(id)
      mat.dispose()
    }
  }, [id, mat])
  return (
    <group position={[x, H + 0.015, z]}>
      <mesh geometry={ledGeo} material={mat} />
      <Edges geometry={ledGeo} color={palette.ink} />
    </group>
  )
}

function CaseFrame({ palette }: { palette: Palette }) {
  const t = 0.12
  const w = CASE_HP * U
  const walls = useMemo(
    () => [
      { geo: new THREE.BoxGeometry(w + t * 2, H + 0.06, t), pos: [0, (H + 0.06) / 2, -D / 2 - t / 2] as const },
      { geo: new THREE.BoxGeometry(w + t * 2, H + 0.06, t), pos: [0, (H + 0.06) / 2, D / 2 + t / 2] as const },
      { geo: new THREE.BoxGeometry(t, H + 0.06, D), pos: [-w / 2 - t / 2, (H + 0.06) / 2, 0] as const },
      { geo: new THREE.BoxGeometry(t, H + 0.06, D), pos: [w / 2 + t / 2, (H + 0.06) / 2, 0] as const },
    ],
    [w],
  )
  return (
    <>
      {walls.map((wall, i) => (
        <group key={i} position={wall.pos as unknown as [number, number, number]}>
          <mesh geometry={wall.geo}>
            <meshBasicMaterial color={palette.paper3} />
          </mesh>
          <Edges geometry={wall.geo} color={palette.ink} />
        </group>
      ))}
    </>
  )
}

/* ---------- jacks and cables ---------- */

const jackNut = new THREE.CylinderGeometry(0.075, 0.075, 0.045, 6)
const jackHole = new THREE.CylinderGeometry(0.04, 0.04, 0.05, 24)
const jackHit = new THREE.CylinderGeometry(0.17, 0.17, 0.5, 12)
const ringGeo = new THREE.RingGeometry(0.115, 0.135, 48)
const plugGeo = new THREE.CylinderGeometry(0.052, 0.058, PLUG_H, 20)

type JackState = 'idle' | 'patched' | 'target' | 'fault' | 'hover'

function JackMesh({
  jackKey,
  palette,
  ink,
  state,
  handlers,
}: {
  jackKey: string
  palette: Palette
  ink: SignalType | null
  state: JackState
  handlers: {
    down: (k: string, e: ThreeEvent<PointerEvent>) => void
    up: (k: string, e: ThreeEvent<PointerEvent>) => void
    over: (k: string | null) => void
  }
}) {
  const p = JACK_POS[jackKey]
  const ringColor = state === 'fault' ? palette.red : state === 'target' || state === 'hover' ? palette.blue : null
  return (
    <group position={[p.x, p.y, p.z]}>
      <mesh geometry={jackNut} position={[0, 0.022, 0]}>
        <meshBasicMaterial color={palette.paper} />
      </mesh>
      <Edges geometry={jackNut} color={palette.ink} threshold={10} />
      <mesh geometry={jackHole} position={[0, 0.027, 0]}>
        <meshBasicMaterial color={ink ? INK_HEX[ink] : palette.ink} />
      </mesh>
      {ringColor && (
        <mesh geometry={ringGeo} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <meshBasicMaterial color={ringColor} side={THREE.DoubleSide} />
        </mesh>
      )}
      <mesh
        geometry={jackHit}
        position={[0, 0.12, 0]}
        visible={false}
        onPointerDown={(e) => handlers.down(jackKey, e)}
        onPointerUp={(e) => handlers.up(jackKey, e)}
        onPointerOver={(e) => {
          e.stopPropagation()
          handlers.over(jackKey)
        }}
        onPointerOut={() => handlers.over(null)}
      />
    </group>
  )
}

function CableMesh({ cable, index, palette, reveal }: { cable: Cable; index: number; palette: Palette; reveal: RefObject<number> }) {
  const a = JACK_POS[cable.from]
  const b = JACK_POS[cable.to]
  const ink = INK_HEX[typeOf(cable.from)]
  const bend = ((index % 3) - 1) * 0.22
  const { tube, outline } = useMemo(() => {
    const curve = cableCurve(a, b, bend)
    return { tube: new THREE.TubeGeometry(curve, 72, 0.03, 10, false), outline: new THREE.TubeGeometry(curve, 72, 0.045, 10, false) }
  }, [a, b, bend])
  useEffect(
    () => () => {
      tube.dispose()
      outline.dispose()
    },
    [tube, outline],
  )
  const born = useRef<number | null>(null)
  useFrame(({ clock }) => {
    // cables draw on like marker strokes once the case has lifted
    if (reveal.current < 1) {
      tube.setDrawRange(0, 0)
      outline.setDrawRange(0, 0)
      return
    }
    if (born.current === null) born.current = clock.elapsedTime + index * 0.07
    const t = clamp01((clock.elapsedTime - born.current) / 0.55)
    const n = Math.floor(easeOutExpo(t) * (tube.index?.count ?? 0) / 6) * 6
    tube.setDrawRange(0, n)
    outline.setDrawRange(0, n)
  })
  return (
    <group>
      <mesh geometry={outline}>
        <meshBasicMaterial color={palette.ink} side={THREE.BackSide} />
      </mesh>
      <mesh geometry={tube}>
        <meshBasicMaterial color={ink} />
      </mesh>
      {[a, b].map((p, i) => (
        <group key={i} position={[p.x, p.y + PLUG_H / 2 + 0.01, p.z]}>
          <mesh geometry={plugGeo}>
            <meshBasicMaterial color={ink} />
          </mesh>
          <Edges geometry={plugGeo} color={palette.ink} />
        </group>
      ))}
    </group>
  )
}

/* ---------- the scene ---------- */

interface Drag {
  from: string // output or input key the cable hangs from
  origin: string // jack the pointer went down on
  picked: boolean // lifted an existing cable
  mode: 'drag' | 'pending'
  x: number
  y: number
}

function Scene(props: SceneProps) {
  const { cables, palette, reduced, onPatch, onUnpatch, onFault, onHover, onReady, hintRef, hintJack, tipRef } = props
  const { camera, size, gl } = useThree()
  const progress = useRef(reduced ? 1 : 0)
  const reveal = useRef(reduced ? 1 : 0)
  const lift = useRef<THREE.Group>(null)
  const start = useRef<number | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const dragRef = useRef<Drag | null>(null)
  const [hover, setHover] = useState<string | null>(null)
  const [fault, setFault] = useState<string | null>(null)
  const pointerWorld = useRef(new THREE.Vector3())
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -(H + 0.3)), [])
  const ptr = useRef({ x: 0, y: 0 })

  const grid = useMemo(() => {
    const t = gridTexture(palette)
    const tile = 4 * U
    t.repeat.set(160 / tile, 160 / tile)
    // align the heavy grid lines with the case's left edge and the panel's top edge
    t.offset.set(1 - (((X0 + 80) / tile) % 1), 1 - (((80 + D / 2) / tile) % 1))
    return t
  }, [palette])
  const title = useMemo(() => titleBlockTexture(palette), [palette])

  useEffect(() => {
    onReady()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // sequencer LEDs follow the engine, outside React renders
  useEffect(
    () =>
      engine.onStep((step) => {
        ledMats.forEach((m, id) => {
          const n = Number(id.split('.l')[1]) - 1
          m.color.set(n === step ? palette.red : palette.paper)
        })
      }),
    [palette],
  )

  const view = useMemo(() => {
    const aspect = size.width / size.height
    if (aspect < 0.9) return { pos: new THREE.Vector3(0, 19, 15.5), look: new THREE.Vector3(0, 0, 0.1), top: 30 }
    if (aspect < 1.4) return { pos: new THREE.Vector3(-0.4, 11.5, 13.5), look: new THREE.Vector3(-0.2, 0, 0.9), top: 20 }
    return { pos: new THREE.Vector3(-2.55, 12.4, 10.3), look: new THREE.Vector3(-2.4, 0, 1.6), top: 18 }
  }, [size.width, size.height])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dragRef.current) endDrag()
    }
    const onUp = () => {
      const d = dragRef.current
      if (d && d.mode === 'drag') endDrag()
    }
    const onMove = (e: PointerEvent) => {
      const r = gl.domElement.getBoundingClientRect()
      ptr.current.x = ((e.clientX - r.left) / r.width) * 2 - 1
      ptr.current.y = -((e.clientY - r.top) / r.height) * 2 + 1
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointermove', onMove)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl])

  const setD = (d: Drag | null) => {
    dragRef.current = d
    setDrag(d)
    gl.domElement.style.cursor = d ? 'grabbing' : ''
  }
  const endDrag = () => setD(null)

  const flashFault = (key: string, reason: string) => {
    setFault(key)
    onFault(key, reason)
    window.setTimeout(() => setFault((f) => (f === key ? null : f)), 900)
  }

  const handlers = {
    down: (key: string, e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      engine.ensure()
      const d = dragRef.current
      if (d && d.mode === 'pending') {
        complete(d, key)
        return
      }
      const existing = cables.find((c) => c.to === key)
      if (existing) {
        onUnpatch(existing.id)
        setD({ from: existing.from, origin: key, picked: true, mode: 'drag', x: e.clientX, y: e.clientY })
      } else {
        setD({ from: key, origin: key, picked: false, mode: 'drag', x: e.clientX, y: e.clientY })
      }
    },
    up: (key: string, e: ThreeEvent<PointerEvent>) => {
      const d = dragRef.current
      if (!d || d.mode !== 'drag') return
      e.stopPropagation()
      const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y)
      if (key === d.origin && moved < 8) {
        setD({ ...d, mode: 'pending' })
        return
      }
      complete(d, key)
    },
    over: (key: string | null) => {
      setHover(key)
      onHover(key)
      if (!dragRef.current) gl.domElement.style.cursor = key ? 'grab' : ''
    },
  }

  const complete = (d: Drag, key: string) => {
    if (key === d.from) {
      endDrag()
      return
    }
    const v = validate(d.from, key, cables)
    if (v.ok) onPatch(v.from, v.to)
    else flashFault(key, v.reason)
    endDrag()
  }

  const targets = useMemo(() => {
    if (!drag) return new Set<string>()
    return new Set(Object.keys(JACK_POS).filter((k) => validate(drag.from, k, cables).ok))
  }, [drag, cables])

  const patchedInk = useMemo(() => {
    const m: Record<string, SignalType> = {}
    cables.forEach((c) => {
      const t = typeOf(c.from)
      m[c.from] = t
      m[c.to] = t
    })
    return m
  }, [cables])

  // live drag cable
  const dragGeo = useRef<{ tube: THREE.TubeGeometry; outline: THREE.TubeGeometry } | null>(null)
  const dragTube = useRef<THREE.Mesh>(null)
  const dragOutline = useRef<THREE.Mesh>(null)
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), look: new THREE.Vector3(), cam: new THREE.Vector3(), proj: new THREE.Vector3() }), [])

  useFrame((state, dt) => {
    const now = state.clock.elapsedTime
    if (start.current === null) start.current = now + 0.25
    if (!reduced) progress.current = clamp01((now - start.current) / 1.9)
    const p = easeOutExpo(progress.current)
    const liftT = easeOutExpo(clamp01((progress.current - 0.12) / 0.7))
    if (lift.current) lift.current.scale.y = Math.max(0.002, liftT)
    if (progress.current >= 0.82) reveal.current = 1

    // camera: from straight above the sheet into the three-quarter view, then a little parallax
    const topPos = tmp.v.set(view.look.x, view.top, view.look.z + 0.01)
    tmp.cam.copy(topPos).lerp(view.pos, p)
    if (!reduced && progress.current >= 1) {
      tmp.cam.x += ptr.current.x * 0.3
      tmp.cam.y += ptr.current.y * 0.18
    }
    camera.position.lerp(tmp.cam, progress.current >= 1 ? 1 - Math.pow(0.001, dt) : 1)
    tmp.look.copy(view.look)
    camera.lookAt(tmp.look)

    // dragged cable follows the pointer on a plane above the panel
    const d = dragRef.current
    if (d && dragTube.current && dragOutline.current) {
      state.raycaster.setFromCamera(state.pointer, camera)
      const hit = state.raycaster.ray.intersectPlane(plane, pointerWorld.current)
      if (hit) {
        const snap = hover && targets.has(hover) ? JACK_POS[hover] : null
        const end = snap ? snap : pointerWorld.current.clone().setY(H)
        const curve = cableCurve(JACK_POS[d.from], end, 0, snap ? PLUG_H : 0.3)
        dragGeo.current?.tube.dispose()
        dragGeo.current?.outline.dispose()
        const tube = new THREE.TubeGeometry(curve, 48, 0.03, 8, false)
        const outline = new THREE.TubeGeometry(curve, 48, 0.045, 8, false)
        dragGeo.current = { tube, outline }
        dragTube.current.geometry = tube
        dragOutline.current.geometry = outline
      }
    }

    // DOM labels: hint on the goal jack, tooltip on the hovered jack
    const place = (el: HTMLDivElement | null, key: string | null) => {
      if (!el) return
      if (!key || progress.current < 1) {
        el.style.opacity = '0'
        return
      }
      tmp.proj.copy(JACK_POS[key]).setY(H + 0.05).project(camera)
      const x = (tmp.proj.x * 0.5 + 0.5) * size.width
      const y = (-tmp.proj.y * 0.5 + 0.5) * size.height
      el.style.opacity = '1'
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
    }
    place(hintRef.current, d ? null : hintJack)
    place(tipRef.current, hover)
  })

  const dragInk = drag ? INK_HEX[typeOf(drag.from)] : palette.ink

  return (
    <>
      <color attach="background" args={[palette.paper]} />
      <fog attach="fog" args={[palette.paper, view.pos.distanceTo(view.look) * 0.85, view.pos.distanceTo(view.look) * 1.9]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[160, 160]} />
        <meshBasicMaterial map={grid} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.6, 0.003, D / 2 + 0.7]}>
        <planeGeometry args={[2.4, 0.72]} />
        <meshBasicMaterial map={title} transparent toneMapped={false} />
      </mesh>
      <group ref={lift} onPointerMissed={() => dragRef.current?.mode === 'pending' && endDrag()}>
        <CaseFrame palette={palette} />
        {SLOTS.map((s) => (
          <ModuleBody key={s.key} slot={s} palette={palette} />
        ))}
        {Object.keys(JACK_POS).map((k) => (
          <JackMesh
            key={k}
            jackKey={k}
            palette={palette}
            ink={patchedInk[k] ?? null}
            state={fault === k ? 'fault' : targets.has(k) ? 'target' : hover === k ? 'hover' : 'idle'}
            handlers={handlers}
          />
        ))}
      </group>
      {cables.map((c, i) => (
        <CableMesh key={c.id} cable={c} index={i} palette={palette} reveal={reveal} />
      ))}
      <group visible={!!drag}>
        <mesh ref={dragOutline}>
          <meshBasicMaterial color={palette.ink} side={THREE.BackSide} />
        </mesh>
        <mesh ref={dragTube}>
          <meshBasicMaterial color={dragInk} />
        </mesh>
      </group>
    </>
  )
}

export default function PatchScene(props: Omit<SceneProps, 'palette'> & { themeKey: string; active: boolean; label: string }) {
  const [palette, setPalette] = useState<Palette | null>(null)
  useEffect(() => {
    let alive = true
    Promise.all([document.fonts.load('800 40px "Archivo Variable"'), document.fonts.load('400 20px "B612 Mono"')])
      .catch(() => null)
      .then(() => alive && setPalette(readPalette()))
    return () => {
      alive = false
    }
  }, [props.themeKey])

  return (
    <Canvas
      flat
      dpr={[1, 1.75]}
      frameloop={props.active ? 'always' : 'never'}
      camera={{ fov: 30, near: 0.1, far: 60, position: [0, 12, 0.01] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      aria-label={props.label}
      role="img"
      style={{ touchAction: 'pan-y' }}
    >
      {palette && <Scene {...props} palette={palette} />}
    </Canvas>
  )
}

export { labelOf }
