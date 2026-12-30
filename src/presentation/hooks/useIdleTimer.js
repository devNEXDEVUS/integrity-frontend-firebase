import { useEffect, useRef } from 'react'

const EVENTS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart']

/** Calls onIdle after `minutes` without user activity (admin panels should not stay open forever). */
export function useIdleTimer({ enabled, minutes, onIdle }) {
  const callback = useRef(onIdle)
  useEffect(() => { callback.current = onIdle }, [onIdle])

  useEffect(() => {
    if (!enabled) return undefined
    let timer
    const reset = () => {
      clearTimeout(timer)
      timer = setTimeout(() => callback.current(), minutes * 60 * 1000)
    }
    reset()
    EVENTS.forEach((e) => window.addEventListener(e, reset, { passive: true }))
    return () => {
      clearTimeout(timer)
      EVENTS.forEach((e) => window.removeEventListener(e, reset))
    }
  }, [enabled, minutes])
}
