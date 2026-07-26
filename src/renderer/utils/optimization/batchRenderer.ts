import React from 'react'

export function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = []
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size))
  }
  return chunks
}

export function batchSetState<T>(
  updates: Array<{ state: T; setter: React.Dispatch<React.SetStateAction<T>> }>,
  frame?: number
): void {
  const batchSize = 8

  const processBatch = (index: number) => {
    const end = Math.min(index + batchSize, updates.length)
    for (let i = index; i < end; i++) {
      updates[i].setter(updates[i].state)
    }
    if (end < updates.length) {
      requestAnimationFrame(() => processBatch(end))
    }
  }

  requestAnimationFrame(() => processBatch(0))
}

export function requestIdleCallbackPolyfill(
  callback: () => void,
  timeout: number = 50
): number {
  if (typeof requestIdleCallback !== 'undefined') {
    return requestIdleCallback(callback, { timeout })
  }
  return setTimeout(callback, 1) as unknown as number
}

export function cancelIdleCallbackPolyfill(id: number): void {
  if (typeof cancelIdleCallback !== 'undefined') {
    cancelIdleCallback(id)
  } else {
    clearTimeout(id)
  }
}

const imageCache = new Map<string, string>()

export function precacheImage(url: string): Promise<void> {
  if (imageCache.has(url)) return Promise.resolve()

  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      imageCache.set(url, url)
      resolve()
    }
    img.onerror = reject
    img.src = url
  })
}

export function precacheImages(urls: string[]): Promise<void> {
  return Promise.allSettled(urls.map(precacheImage)).then(() => undefined)
}

export function getCachedImage(url: string): string | undefined {
  return imageCache.get(url)
}

export function clearImageCache(): void {
  imageCache.clear()
}

const MAX_CACHE_SIZE = 100

export function trimImageCache(): void {
  if (imageCache.size > MAX_CACHE_SIZE) {
    const entries = Array.from(imageCache.entries())
    const toDelete = entries.slice(0, imageCache.size - MAX_CACHE_SIZE)
    for (const [key] of toDelete) {
      imageCache.delete(key)
    }
  }
}
