import React, { useRef, useEffect } from 'react'

export function measureRenderTime(componentName: string): () => void {
  const start = performance.now()
  return () => {
    const elapsed = performance.now() - start
    if (elapsed > 16) {
      console.debug(`[SlowRender] ${componentName} took ${elapsed.toFixed(1)}ms`)
    }
  }
}

export function shouldComponentUpdate<T extends Record<string, any>>(
  prevProps: T,
  nextProps: T,
  keys?: (keyof T)[]
): boolean {
  const checkKeys = keys || Object.keys(prevProps) as (keyof T)[]
  for (const key of checkKeys) {
    if (prevProps[key] !== nextProps[key]) return true
  }
  return false
}

export function useComponentCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  deps: any[] = [],
  ttl: number = 60000
): { data: T | null; loading: boolean; error: Error | null } {
  const [data, setData] = React.useState<T | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<Error | null>(null)
  const abortRef = useRef<AbortController>()

  useEffect(() => {
    const controller = new AbortController()
    abortRef.current = controller

    setLoading(true)
    setError(null)

    ;(async () => {
      try {
        const result = await fetcher()
        if (!controller.signal.aborted) {
          setData(result)
          setLoading(false)
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err as Error)
          setLoading(false)
        }
      }
    })()

    return () => controller.abort()
  }, deps)

  return { data, loading, error }
}

export function batchDOMReads(callback: () => void): void {
  requestAnimationFrame(() => callback())
}

export function deferWork(callback: () => void, priority: 'high' | 'low' = 'low'): void {
  if (priority === 'high') {
    requestAnimationFrame(() => callback())
  } else {
    if (typeof requestIdleCallback !== 'undefined') {
      requestIdleCallback(() => callback(), { timeout: 100 })
    } else {
      setTimeout(callback, 50)
    }
  }
}
