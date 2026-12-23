import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import { CASE_BY_ID, MODULE_BY_SLUG } from '../data/modules'

export interface CartLine {
  sku: string // module slug or case id
  qty: number
}

export interface Placed {
  uid: string
  slug: string
}

export type Theme = 'system' | 'light' | 'dark'

interface State {
  cart: CartLine[]
  build: { caseId: string; placed: Placed[] }
  theme: Theme
}

type Action =
  | { type: 'cart/add'; sku: string; qty?: number }
  | { type: 'cart/set'; sku: string; qty: number }
  | { type: 'cart/remove'; sku: string }
  | { type: 'cart/clear' }
  | { type: 'build/case'; caseId: string }
  | { type: 'build/add'; slug: string }
  | { type: 'build/remove'; uid: string }
  | { type: 'build/reorder'; placed: Placed[] }
  | { type: 'build/move'; uid: string; by: -1 | 1 }
  | { type: 'build/clear' }
  | { type: 'build/toCart' }
  | { type: 'theme'; theme: Theme }

const KEY = 'halyard:v1'

const initial: State = {
  cart: [],
  build: { caseId: 'case-84', placed: [] },
  theme: 'light',
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return initial
    const parsed = JSON.parse(raw) as Partial<State>
    return {
      cart: (parsed.cart ?? []).filter((l) => MODULE_BY_SLUG[l.sku] || CASE_BY_ID[l.sku]),
      build: {
        caseId: CASE_BY_ID[parsed.build?.caseId ?? ''] ? parsed.build!.caseId : 'case-84',
        placed: (parsed.build?.placed ?? []).filter((p) => MODULE_BY_SLUG[p.slug]),
      },
      theme: parsed.theme ?? 'light',
    }
  } catch {
    return initial
  }
}

let uidSeq = 0
const uid = () => `m${Date.now().toString(36)}${(uidSeq++).toString(36)}`

function addToCart(cart: CartLine[], sku: string, qty = 1): CartLine[] {
  const found = cart.find((l) => l.sku === sku)
  if (found) return cart.map((l) => (l.sku === sku ? { ...l, qty: Math.min(9, l.qty + qty) } : l))
  return [...cart, { sku, qty: Math.min(9, qty) }]
}

function reducer(state: State, a: Action): State {
  switch (a.type) {
    case 'cart/add':
      return { ...state, cart: addToCart(state.cart, a.sku, a.qty) }
    case 'cart/set':
      return { ...state, cart: state.cart.map((l) => (l.sku === a.sku ? { ...l, qty: Math.max(1, Math.min(9, a.qty)) } : l)) }
    case 'cart/remove':
      return { ...state, cart: state.cart.filter((l) => l.sku !== a.sku) }
    case 'cart/clear':
      return { ...state, cart: [] }
    case 'build/case':
      return { ...state, build: { ...state.build, caseId: a.caseId } }
    case 'build/add':
      return { ...state, build: { ...state.build, placed: [...state.build.placed, { uid: uid(), slug: a.slug }] } }
    case 'build/remove':
      return { ...state, build: { ...state.build, placed: state.build.placed.filter((p) => p.uid !== a.uid) } }
    case 'build/reorder':
      return { ...state, build: { ...state.build, placed: a.placed } }
    case 'build/move': {
      const list = [...state.build.placed]
      const i = list.findIndex((p) => p.uid === a.uid)
      const j = i + a.by
      if (i < 0 || j < 0 || j >= list.length) return state
      ;[list[i], list[j]] = [list[j], list[i]]
      return { ...state, build: { ...state.build, placed: list } }
    }
    case 'build/clear':
      return { ...state, build: { ...state.build, placed: [] } }
    case 'build/toCart': {
      let cart = addToCart(state.cart, state.build.caseId)
      for (const p of state.build.placed) cart = addToCart(cart, p.slug)
      return { ...state, cart }
    }
    case 'theme':
      return { ...state, theme: a.theme }
  }
}

const Ctx = createContext<{ state: State; dispatch: React.Dispatch<Action> } | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* storage unavailable: state stays in memory */
    }
  }, [state])

  useEffect(() => {
    const root = document.documentElement
    if (state.theme === 'system') root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', state.theme)
  }, [state.theme])

  const value = useMemo(() => ({ state, dispatch }), [state])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore outside StoreProvider')
  return v
}

export function priceOf(sku: string) {
  return MODULE_BY_SLUG[sku]?.price ?? CASE_BY_ID[sku]?.price ?? 0
}

export function nameOf(sku: string) {
  const m = MODULE_BY_SLUG[sku]
  if (m) return m.name
  const c = CASE_BY_ID[sku]
  return c ? `${c.name} case` : sku
}

export function cartCount(cart: CartLine[]) {
  return cart.reduce((n, l) => n + l.qty, 0)
}
