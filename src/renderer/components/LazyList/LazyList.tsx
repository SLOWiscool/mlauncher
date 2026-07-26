import React, { useState, useEffect, useRef, useCallback, memo } from 'react'

export interface LazyListProps<T> {
  items: T[]
  pageSize?: number
  renderItem: (item: T, index: number) => React.ReactNode
  keyExtractor: (item: T, index: number) => string
  className?: string
  style?: React.CSSProperties
  emptyState?: React.ReactNode
  loader?: React.ReactNode
}

function LazyListInner<T>({
  items,
  pageSize = 20,
  renderItem,
  keyExtractor,
  className,
  style,
  emptyState,
  loader
}: LazyListProps<T>) {
  const [displayCount, setDisplayCount] = useState(pageSize)
  const [isLoading, setIsLoading] = useState(false)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const visibleItems = items.slice(0, displayCount)
  const hasMore = displayCount < items.length

  const loadMore = useCallback(() => {
    if (isLoading || !hasMore) return
    setIsLoading(true)

    requestAnimationFrame(() => {
      setDisplayCount(prev => Math.min(prev + pageSize, items.length))
      setIsLoading(false)
    })
  }, [isLoading, hasMore, items.length, pageSize])

  useEffect(() => {
    setDisplayCount(pageSize)
  }, [items])

  useEffect(() => {
    if (!hasMore) return

    const sentinel = sentinelRef.current
    if (!sentinel) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadMore()
      },
      { rootMargin: '100px' }
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasMore, loadMore])

  if (items.length === 0 && emptyState) {
    return <div className={className} style={style}>{emptyState}</div>
  }

  return (
    <div className={className} style={style}>
      {visibleItems.map((item, i) => (
        <React.Fragment key={keyExtractor(item, i)}>
          {renderItem(item, i)}
        </React.Fragment>
      ))}
      {hasMore && (
        <div ref={sentinelRef} style={{ height: 1 }}>
          {loader || <div style={{ padding: 16, textAlign: 'center', color: 'var(--text-secondary)' }}>Loading more...</div>}
        </div>
      )}
    </div>
  )
}

export const LazyList = memo(LazyListInner) as typeof LazyListInner

export interface RenderAtIntervalProps<T> {
  items: T[]
  batchSize?: number
  interval?: number
  renderItem: (item: T, index: number) => React.ReactNode
  keyExtractor: (item: T, index: number) => string
  children?: React.ReactNode
}

export function RenderAtInterval<T>({
  items,
  batchSize = 10,
  interval = 16,
  renderItem,
  keyExtractor,
  children
}: RenderAtIntervalProps<T>) {
  const [visibleCount, setVisibleCount] = useState(batchSize)

  useEffect(() => {
    setVisibleCount(batchSize)
  }, [items])

  useEffect(() => {
    if (visibleCount >= items.length) return

    const timer = setTimeout(() => {
      setVisibleCount(prev => Math.min(prev + batchSize, items.length))
    }, interval)

    return () => clearTimeout(timer)
  }, [visibleCount, items.length, batchSize, interval])

  return (
    <>
      {items.slice(0, visibleCount).map((item, i) => (
        <React.Fragment key={keyExtractor(item, i)}>
          {renderItem(item, i)}
        </React.Fragment>
      ))}
      {children}
    </>
  )
}
