import { useEffect, useRef, useCallback } from 'react'

type CleanupFn = () => void

export function useCleanup(): (fn: CleanupFn) => void {
  const fns = useRef<CleanupFn[]>([])

  useEffect(() => {
    return () => {
      for (const fn of fns.current) {
        try { fn() } catch {}
      }
      fns.current = []
    }
  }, [])

  const add = useCallback((fn: CleanupFn) => {
    fns.current.push(fn)
  }, [])

  return add
}

export function useAbortController(): [AbortController, () => void] {
  const controllerRef = useRef<AbortController | null>(null)

  const getController = useCallback(() => {
    if (controllerRef.current) {
      controllerRef.current.abort()
    }
    const controller = new AbortController()
    controllerRef.current = controller
    return controller
  }, [])

  useEffect(() => {
    return () => controllerRef.current?.abort()
  }, [])

  return [getController(), () => controllerRef.current?.abort()]
}

export function useDebounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): T {
  const timerRef = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  return useCallback(
    ((...args: any[]) => {
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => fn(...args), delay)
    }) as T,
    [fn, delay]
  )
}

export function useThrottle<T extends (...args: any[]) => any>(
  fn: T,
  limit: number
): T {
  const inThrottle = useRef(false)

  return useCallback(
    ((...args: any[]) => {
      if (!inThrottle.current) {
        fn(...args)
        inThrottle.current = true
        setTimeout(() => { inThrottle.current = false }, limit)
      }
    }) as T,
    [fn, limit]
  )
}

export function useEventCleanup(
  target: EventTarget | null,
  event: string,
  handler: EventListenerOrEventListenerObject
): void {
  useEffect(() => {
    if (!target) return
    target.addEventListener(event, handler)
    return () => target.removeEventListener(event, handler)
  }, [target, event, handler])
}
