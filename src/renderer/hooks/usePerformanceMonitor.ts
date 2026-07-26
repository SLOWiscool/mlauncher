import { useEffect, useRef, useState } from 'react'

interface PerfMetrics {
  fps: number
  memoryMB: number
  renderTime: number
}

export function usePerformanceMonitor(enabled: boolean = false): PerfMetrics {
  const [metrics, setMetrics] = useState<PerfMetrics>({ fps: 60, memoryMB: 0, renderTime: 0 })
  const frameCount = useRef(0)
  const lastTime = useRef(performance.now())
  const frameId = useRef<number>()

  useEffect(() => {
    if (!enabled) return

    const measure = (time: number) => {
      frameCount.current++

      if (time - lastTime.current >= 1000) {
        const fps = Math.round(frameCount.current * 1000 / (time - lastTime.current))
        frameCount.current = 0
        lastTime.current = time

        let memoryMB = 0
        if ((performance as any).memory) {
          memoryMB = Math.round((performance as any).memory.usedJSHeapSize / 1048576)
        }

        setMetrics({ fps, memoryMB, renderTime: 0 })
      }

      frameId.current = requestAnimationFrame(measure)
    }

    frameId.current = requestAnimationFrame(measure)
    return () => {
      if (frameId.current) cancelAnimationFrame(frameId.current)
    }
  }, [enabled])

  return metrics
}

export function useRenderCount(componentName: string): void {
  const count = useRef(0)
  count.current++

  useEffect(() => {
    if (count.current > 1) {
      console.debug(`[Perf] ${componentName} rendered ${count.current} times`)
    }
  })
}
