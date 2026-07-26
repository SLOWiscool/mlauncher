import React, { useRef, useState, useCallback, useEffect, useMemo, memo } from 'react'

export interface VirtualListProps<T> {
  items: T[]
  itemHeight: number
  overscan?: number
  gap?: number
  renderItem: (item: T, index: number, isVisible: boolean) => React.ReactNode
  keyExtractor: (item: T, index: number) => string
  className?: string
  style?: React.CSSProperties
  emptyState?: React.ReactNode
  onEndReached?: () => void
  endReachedThreshold?: number
}

function VirtualListInner<T>({
  items,
  itemHeight,
  overscan = 3,
  gap = 0,
  renderItem,
  keyExtractor,
  className,
  style,
  emptyState,
  onEndReached,
  endReachedThreshold = 200
}: VirtualListProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const [containerHeight, setContainerHeight] = useState(0)
  const rafRef = useRef<number>()

  const totalHeight = items.length * itemHeight + Math.max(0, items.length - 1) * gap

  const startIndex = Math.max(0, Math.floor(scrollTop / (itemHeight + gap)) - overscan)
  const endIndex = Math.min(
    items.length - 1,
    Math.ceil((scrollTop + containerHeight) / (itemHeight + gap)) + overscan
  )

  const visibleItems = useMemo(
    () => items.slice(startIndex, endIndex + 1),
    [items, startIndex, endIndex]
  )

  const handleScroll = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(() => {
      if (containerRef.current) {
        setScrollTop(containerRef.current.scrollTop)
      }
    })
  }, [])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerHeight(entry.contentRect.height)
      }
    })
    observer.observe(container)
    setContainerHeight(container.clientHeight)

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  useEffect(() => {
    if (!onEndReached || items.length === 0) return
    const scrollBottom = scrollTop + containerHeight
    const contentBottom = totalHeight
    if (contentBottom - scrollBottom < endReachedThreshold) {
      onEndReached()
    }
  }, [scrollTop, containerHeight, totalHeight, onEndReached, endReachedThreshold, items.length])

  const offsetY = startIndex * (itemHeight + gap)

  if (items.length === 0 && emptyState) {
    return <div className={className} style={style}>{emptyState}</div>
  }

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        overflowY: 'auto',
        overflowX: 'hidden',
        ...style
      }}
      onScroll={handleScroll}
    >
      <div
        style={{
          height: totalHeight,
          position: 'relative'
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            transform: `translateY(${offsetY}px)`
          }}
        >
          {visibleItems.map((item, i) => (
            <div
              key={keyExtractor(item, startIndex + i)}
              style={{
                height: itemHeight,
                marginBottom: i < visibleItems.length - 1 ? gap : 0
              }}
            >
              {renderItem(item, startIndex + i, true)}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export const VirtualList = memo(VirtualListInner) as typeof VirtualListInner

export interface VirtualGridProps<T> {
  items: T[]
  itemWidth: number
  itemHeight: number
  overscan?: number
  gap?: number
  renderItem: (item: T, index: number) => React.ReactNode
  keyExtractor: (item: T, index: number) => string
  className?: string
  style?: React.CSSProperties
  emptyState?: React.ReactNode
}

function VirtualGridInner<T>({
  items,
  itemWidth,
  itemHeight,
  overscan = 3,
  gap = 8,
  renderItem,
  keyExtractor,
  className,
  style,
  emptyState
}: VirtualGridProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const [containerWidth, setContainerWidth] = useState(0)
  const [containerHeight, setContainerHeight] = useState(0)
  const rafRef = useRef<number>()

  const columns = Math.max(1, Math.floor((containerWidth + gap) / (itemWidth + gap)))
  const rows = Math.ceil(items.length / columns)
  const totalHeight = rows * itemHeight + Math.max(0, rows - 1) * gap

  const startRow = Math.max(0, Math.floor(scrollTop / (itemHeight + gap)) - overscan)
  const endRow = Math.min(
    rows - 1,
    Math.ceil((scrollTop + containerHeight) / (itemHeight + gap)) + overscan
  )

  const startIndex = startRow * columns
  const endIndex = Math.min(items.length - 1, (endRow + 1) * columns - 1)
  const visibleItems = useMemo(
    () => items.slice(startIndex, endIndex + 1),
    [items, startIndex, endIndex]
  )

  const handleScroll = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(() => {
      if (containerRef.current) {
        setScrollTop(containerRef.current.scrollTop)
      }
    })
  }, [])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width)
        setContainerHeight(entry.contentRect.height)
      }
    })
    observer.observe(container)
    setContainerWidth(container.clientWidth)
    setContainerHeight(container.clientHeight)

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  if (items.length === 0 && emptyState) {
    return <div className={className} style={style}>{emptyState}</div>
  }

  const visibleRowStart = Math.floor(visibleItems[0] ? (startIndex / columns) : 0)
  const offsetY = visibleRowStart * (itemHeight + gap)

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ overflowY: 'auto', overflowX: 'hidden', ...style }}
      onScroll={handleScroll}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            transform: `translateY(${offsetY}px)`,
            display: 'flex',
            flexWrap: 'wrap',
            gap
          }}
        >
          {visibleItems.map((item, i) => (
            <div
              key={keyExtractor(item, startIndex + i)}
              style={{ width: itemWidth, height: itemHeight }}
            >
              {renderItem(item, startIndex + i)}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export const VirtualGrid = memo(VirtualGridInner) as typeof VirtualGridInner
