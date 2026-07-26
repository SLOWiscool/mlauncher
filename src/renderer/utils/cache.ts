interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number
  size: number
}

class LRUCache<T> {
  private cache: Map<string, CacheEntry<T>>
  private maxSize: number
  private currentSize: number
  private maxEntries: number
  private accessOrder: string[]

  constructor(maxEntries: number = 200, maxSizeMB: number = 50) {
    this.cache = new Map()
    this.maxEntries = maxEntries
    this.maxSize = maxSizeMB * 1024 * 1024
    this.currentSize = 0
    this.accessOrder = []
  }

  get(key: string): T | undefined {
    const entry = this.cache.get(key)
    if (!entry) return undefined

    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key)
      this.currentSize -= entry.size
      return undefined
    }

    this.updateAccess(key)
    return entry.data
  }

  set(key: string, data: T, ttl: number = 60000): void {
    const size = this.estimateSize(data)

    if (size > this.maxSize) return

    while (this.currentSize + size > this.maxSize && this.cache.size > 0) {
      this.evictLRU()
    }

    while (this.cache.size >= this.maxEntries) {
      this.evictLRU()
    }

    if (this.cache.has(key)) {
      this.currentSize -= this.cache.get(key)!.size
    }

    this.cache.set(key, { data, timestamp: Date.now(), ttl, size })
    this.currentSize += size
    this.updateAccess(key)
  }

  has(key: string): boolean {
    const entry = this.cache.get(key)
    if (!entry) return false

    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key)
      this.currentSize -= entry.size
      return false
    }

    return true
  }

  delete(key: string): void {
    const entry = this.cache.get(key)
    if (entry) {
      this.currentSize -= entry.size
      this.cache.delete(key)
    }
  }

  clear(): void {
    this.cache.clear()
    this.currentSize = 0
    this.accessOrder = []
  }

  getSize(): number {
    return this.cache.size
  }

  getMemoryUsage(): number {
    return this.currentSize
  }

  private estimateSize(data: T): number {
    try {
      const json = JSON.stringify(data)
      return json.length * 2
    } catch {
      return 1024
    }
  }

  private updateAccess(key: string): void {
    this.accessOrder = this.accessOrder.filter(k => k !== key)
    this.accessOrder.push(key)
  }

  private evictLRU(): void {
    if (this.accessOrder.length === 0) return
    const oldest = this.accessOrder.shift()
    if (oldest) {
      const entry = this.cache.get(oldest)
      if (entry) {
        this.currentSize -= entry.size
        this.cache.delete(oldest)
      }
    }
  }
}

export const dataCache = new LRUCache<any>(200, 50)

export const manifestCache = new LRUCache<any>(50, 20)
export const projectCache = new LRUCache<any>(100, 30)
export const imageCache = new LRUCache<string>(50, 10)

export function createCacheKey(...parts: (string | number | undefined)[]): string {
  return parts.filter(p => p !== undefined).join(':')
}

export function clearAllCaches(): void {
  dataCache.clear()
  manifestCache.clear()
  projectCache.clear()
  imageCache.clear()
}

export function getCacheStats(): { entries: number; memoryMB: number } {
  const totalMemory = dataCache.getMemoryUsage() +
    manifestCache.getMemoryUsage() +
    projectCache.getMemoryUsage() +
    imageCache.getMemoryUsage()
  return {
    entries: dataCache.getSize() + manifestCache.getSize() + projectCache.getSize() + imageCache.getSize(),
    memoryMB: Math.round(totalMemory / (1024 * 1024) * 100) / 100
  }
}
