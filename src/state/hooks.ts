import { useEffect, useState } from 'react'
import { useStore } from './store'

function useMedia(query: string) {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')

/** 'light' | 'dark' after resolving the user's choice against the system setting. */
export function useResolvedTheme() {
  const { state } = useStore()
  const sysDark = useMedia('(prefers-color-scheme: dark)')
  return state.theme === 'system' ? (sysDark ? 'dark' : 'light') : state.theme
}
