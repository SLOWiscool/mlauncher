import { EventEmitter } from 'events'
import { Logger } from '../logging/Logger'
import { MODRINTH_API_URL } from './types'
import type {
  ModrinthSearchOptions, ModrinthSearchResult, ModrinthProject,
  ModrinthVersion, ModrinthAuthor, ModrinthCategory, ModrinthLoader,
  ModrinthProjectHit
} from './types'

export class ModrinthApi extends EventEmitter {
  private logger: Logger
  private cache: Map<string, { data: unknown; timestamp: number; ttl: number }> = new Map()
  private readonly cacheTTL = 60000 // 1 minute

  constructor(logger: Logger) {
    super()
    this.logger = logger
  }

  async search(options: ModrinthSearchOptions): Promise<ModrinthSearchResult> {
    const params = new URLSearchParams()
    params.set('query', options.query || '')
    params.set('index', options.index || 'relevance')
    params.set('offset', String(options.offset || 0))
    params.set('limit', String(Math.min(options.limit || 20, 100)))

    if (options.facets && options.facets.length > 0) {
      params.set('facets', JSON.stringify(options.facets))
    }

    const cacheKey = `search:${params.toString()}`
    const cached = this.getCache<ModrinthSearchResult>(cacheKey)
    if (cached) return cached

    const response = await fetch(`${MODRINTH_API_URL}/search?${params}`, {
      headers: {
        'User-Agent': 'MLauncher/1.0.0 (github.com/SLOWiscool/mlauncher)',
        'Content-Type': 'application/json'
      }
    })

    if (!response.ok) {
      throw new Error(`Modrinth search failed: HTTP ${response.status}`)
    }

    const data: ModrinthSearchResult = await response.json()
    this.setCache(cacheKey, data)
    return data
  }

  async getProject(projectId: string): Promise<ModrinthProject> {
    const cacheKey = `project:${projectId}`
    const cached = this.getCache<ModrinthProject>(cacheKey)
    if (cached) return cached

    const response = await fetch(`${MODRINTH_API_URL}/project/${projectId}`, {
      headers: { 'User-Agent': 'MLauncher/1.0.0 (github.com/SLOWiscool/mlauncher)' }
    })

    if (!response.ok) {
      throw new Error(`Modrinth project fetch failed: HTTP ${response.status}`)
    }

    const data: ModrinthProject = await response.json()
    this.setCache(cacheKey, data, 300000) // 5 min cache for project details
    return data
  }

  async getProjects(projectIds: string[]): Promise<ModrinthProject[]> {
    if (projectIds.length === 0) return []

    const response = await fetch(`${MODRINTH_API_URL}/projects`, {
      method: 'POST',
      headers: {
        'User-Agent': 'MLauncher/1.0',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ ids: projectIds })
    })

    if (!response.ok) {
      throw new Error(`Modrinth bulk project fetch failed: HTTP ${response.status}`)
    }

    return response.json()
  }

  async getProjectVersions(
    projectId: string,
    gameVersions?: string[],
    loaders?: string[]
  ): Promise<ModrinthVersion[]> {
    const params = new URLSearchParams()
    if (gameVersions && gameVersions.length > 0) {
      params.set('game_versions', JSON.stringify(gameVersions))
    }
    if (loaders && loaders.length > 0) {
      params.set('loaders', JSON.stringify(loaders))
    }

    const queryString = params.toString()
    const cacheKey = `versions:${projectId}:${queryString}`
    const cached = this.getCache<ModrinthVersion[]>(cacheKey)
    if (cached) return cached

    const url = `${MODRINTH_API_URL}/project/${projectId}/version${queryString ? `?${queryString}` : ''}`
    const response = await fetch(url, {
      headers: { 'User-Agent': 'MLauncher/1.0.0 (github.com/SLOWiscool/mlauncher)' }
    })

    if (!response.ok) {
      throw new Error(`Modrinth versions fetch failed: HTTP ${response.status}`)
    }

    const data: ModrinthVersion[] = await response.json()
    this.setCache(cacheKey, data)
    return data
  }

  async getVersion(versionId: string): Promise<ModrinthVersion> {
    const cacheKey = `version:${versionId}`
    const cached = this.getCache<ModrinthVersion>(cacheKey)
    if (cached) return cached

    const response = await fetch(`${MODRINTH_API_URL}/version/${versionId}`, {
      headers: { 'User-Agent': 'MLauncher/1.0.0 (github.com/SLOWiscool/mlauncher)' }
    })

    if (!response.ok) {
      throw new Error(`Modrinth version fetch failed: HTTP ${response.status}`)
    }

    const data: ModrinthVersion = await response.json()
    this.setCache(cacheKey, data)
    return data
  }

  async getUser(userId: string): Promise<ModrinthAuthor> {
    const cacheKey = `user:${userId}`
    const cached = this.getCache<ModrinthAuthor>(cacheKey)
    if (cached) return cached

    const response = await fetch(`${MODRINTH_API_URL}/user/${userId}`, {
      headers: { 'User-Agent': 'MLauncher/1.0.0 (github.com/SLOWiscool/mlauncher)' }
    })

    if (!response.ok) {
      throw new Error(`Modrinth user fetch failed: HTTP ${response.status}`)
    }

    const data: ModrinthAuthor = await response.json()
    this.setCache(cacheKey, data, 300000)
    return data
  }

  async getGameVersions(): Promise<string[]> {
    const cacheKey = 'game_versions'
    const cached = this.getCache<string[]>(cacheKey)
    if (cached) return cached

    try {
      const response = await fetch(`${MODRINTH_API_URL}/tag/game_version`, {
        headers: { 'User-Agent': 'MLauncher/1.0.0 (github.com/SLOWiscool/mlauncher)' }
      })
      if (!response.ok) return []
      const data = await response.json()
      const versions = data.map((v: any) => v.version)
      this.setCache(cacheKey, versions, 3600000)
      return versions
    } catch {
      return []
    }
  }

  async getCategories(): Promise<ModrinthCategory[]> {
    const cacheKey = 'categories'
    const cached = this.getCache<ModrinthCategory[]>(cacheKey)
    if (cached) return cached

    const response = await fetch(`${MODRINTH_API_URL}/tag/category`, {
      headers: { 'User-Agent': 'MLauncher/1.0.0 (github.com/SLOWiscool/mlauncher)' }
    })

    if (!response.ok) return []

    const data: ModrinthCategory[] = await response.json()
    this.setCache(cacheKey, data, 3600000) // 1 hour cache
    return data
  }

  async getLoaders(): Promise<ModrinthLoader[]> {
    const cacheKey = 'loaders'
    const cached = this.getCache<ModrinthLoader[]>(cacheKey)
    if (cached) return cached

    const response = await fetch(`${MODRINTH_API_URL}/tag/loader`, {
      headers: { 'User-Agent': 'MLauncher/1.0.0 (github.com/SLOWiscool/mlauncher)' }
    })

    if (!response.ok) return []

    const data: ModrinthLoader[] = await response.json()
    this.setCache(cacheKey, data, 3600000)
    return data
  }

  async getFeaturedMods(): Promise<ModrinthProjectHit[]> {
    try {
      const result = await this.search({
        query: '',
        facets: [['project_type:mod']],
        index: 'downloads',
        limit: 30
      })
      const featured = result.hits.filter(h => h.featured)
      return (featured.length > 0 ? featured : result.hits).slice(0, 10)
    } catch {
      return []
    }
  }

  async getTrendingMods(): Promise<ModrinthProjectHit[]> {
    try {
      const result = await this.search({
        query: '',
        facets: [['project_type:mod']],
        index: 'downloads',
        limit: 20
      })
      return result.hits
    } catch {
      return []
    }
  }

  async getRecentlyUpdated(): Promise<ModrinthProjectHit[]> {
    try {
      const result = await this.search({
        query: '',
        facets: [['project_type:mod']],
        index: 'updated',
        limit: 20
      })
      return result.hits
    } catch {
      return []
    }
  }

  async downloadVersionFile(
    version: ModrinthVersion,
    destination: string
  ): Promise<boolean> {
    try {
      const primaryFile = version.files.find(f => f.primary) || version.files[0]
      if (!primaryFile) return false

      this.emit('download:start', { name: primaryFile.filename, size: primaryFile.size })

      const response = await fetch(primaryFile.url)
      if (!response.ok) throw new Error(`Download failed: HTTP ${response.status}`)

      const reader = response.body?.getReader()
      const writer = (await import('fs')).createWriteStream(destination)

      let received = 0
      const total = primaryFile.size

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          received += value.length
          writer.write(value)
          this.emit('download:progress', { received, total })
        }
      }

      writer.close()
      this.emit('download:complete', { path: destination })
      return true
    } catch (error) {
      this.emit('download:error', (error as Error).message)
      return false
    }
  }

  private getCache<T>(key: string): T | null {
    const entry = this.cache.get(key)
    if (entry && Date.now() - entry.timestamp < entry.ttl) {
      return entry.data as T
    }
    this.cache.delete(key)
    return null
  }

  private setCache(key: string, data: any, ttl?: number): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: ttl ?? this.cacheTTL
    })
  }

  clearCache(): void {
    this.cache.clear()
  }
}
