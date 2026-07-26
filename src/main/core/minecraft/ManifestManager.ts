import * as path from 'path'
import * as fs from 'fs/promises'
import { EventEmitter } from 'events'
import type { VersionManifest, VersionManifestEntry, VersionJson } from './types'
import { MANIFEST_URL } from './types'
import { DirectoryManager } from '../directories/DirectoryManager'
import { Logger } from '../logging/Logger'
import { FileVerifier } from '../files/FileVerifier'
import { LauncherError, ErrorCodes } from '../errors/LauncherError'

export class ManifestManager extends EventEmitter {
  private manifest: VersionManifest | null = null
  private versionCache: Map<string, VersionJson> = new Map()
  private dirManager: DirectoryManager
  private logger: Logger
  private fileVerifier: FileVerifier

  constructor(dirManager: DirectoryManager, logger: Logger, fileVerifier: FileVerifier) {
    super()
    this.dirManager = dirManager
    this.logger = logger
    this.fileVerifier = fileVerifier
  }

  async fetchManifest(force: boolean = false): Promise<VersionManifest> {
    if (this.manifest && !force) {
      return this.manifest
    }

    const cachePath = path.join(this.dirManager.getCacheDir(), 'version_manifest.json')

    // Try loading from cache first
    if (!force) {
      try {
        const cached = await fs.readFile(cachePath, 'utf-8')
        const parsed = JSON.parse(cached) as VersionManifest
        if (parsed.versions && parsed.latest) {
          this.manifest = parsed
          this.logger.info('Manifest', 'Loaded version manifest from cache')
          return this.manifest
        }
      } catch {
        // Cache miss, fetch from network
      }
    }

    this.logger.info('Manifest', 'Fetching version manifest from Mojang')

    try {
      const response = await fetch(MANIFEST_URL, {
        headers: { 'User-Agent': 'MLauncher/1.0' }
      })

      if (!response.ok) {
        throw new LauncherError(
          ErrorCodes.DOWNLOAD_FAILED,
          `Failed to fetch version manifest: HTTP ${response.status}`,
          { url: MANIFEST_URL, status: response.status }
        )
      }

      const data = await response.json() as VersionManifest

      if (!data.versions || !Array.isArray(data.versions)) {
        throw new LauncherError(
          ErrorCodes.DOWNLOAD_FAILED,
          'Invalid version manifest format',
          { url: MANIFEST_URL }
        )
      }

      this.manifest = data

      // Cache to disk
      await fs.writeFile(cachePath, JSON.stringify(data), 'utf-8')

      this.logger.info('Manifest', `Fetched ${data.versions.length} versions from manifest`)
      this.emit('manifest:updated', this.getVersionSummary())

      return this.manifest
    } catch (error) {
      if (error instanceof LauncherError) throw error

      throw new LauncherError(
        ErrorCodes.DOWNLOAD_FAILED,
        `Failed to fetch version manifest: ${(error as Error).message}`,
        { url: MANIFEST_URL }
      )
    }
  }

  async fetchVersionJson(versionId: string, force: boolean = false): Promise<VersionJson> {
    // Check in-memory cache
    const cached = this.versionCache.get(versionId)
    if (cached && !force) return cached

    // Check disk cache
    const versionJsonPath = this.dirManager.getVersionJsonPath(versionId)
    if (!force) {
      try {
        const data = await fs.readFile(versionJsonPath, 'utf-8')
        let parsed = JSON.parse(data) as VersionJson
        if (parsed.inheritsFrom && parsed.inheritsFrom !== versionId) {
          const parent = await this.fetchVersionJson(parsed.inheritsFrom, false)
          parsed = this.mergeInherited(parsed, parent)
        }
        this.versionCache.set(versionId, parsed)
        return parsed
      } catch {
        // Not cached, fetch from URL
      }
    }

    // Get the manifest entry URL
    const manifest = await this.fetchManifest()
    const entry = manifest.versions.find(v => v.id === versionId)
    if (!entry) {
      throw new LauncherError(
        ErrorCodes.NOT_FOUND,
        `Version '${versionId}' not found in manifest`,
        { versionId }
      )
    }

    this.logger.info('Manifest', `Fetching version JSON: ${versionId}`)

    try {
      const response = await fetch(entry.url)
      if (!response.ok) {
        throw new LauncherError(
          ErrorCodes.DOWNLOAD_FAILED,
          `Failed to fetch version JSON: HTTP ${response.status}`,
          { url: entry.url, versionId }
        )
      }

      let versionJson = await response.json() as VersionJson

      // Resolve inheritsFrom chain
      if (versionJson.inheritsFrom && versionJson.inheritsFrom !== versionId) {
        this.logger.info('Manifest', `Version ${versionId} inherits from ${versionJson.inheritsFrom}`)
        const parent = await this.fetchVersionJson(versionJson.inheritsFrom, force)
        versionJson = this.mergeInherited(versionJson, parent)
      }

      // Cache to disk
      await fs.mkdir(path.dirname(versionJsonPath), { recursive: true })
      await fs.writeFile(versionJsonPath, JSON.stringify(versionJson, null, 2), 'utf-8')

      this.versionCache.set(versionId, versionJson)
      this.emit('version:fetched', versionId, versionJson)

      return versionJson
    } catch (error) {
      if (error instanceof LauncherError) throw error

      throw new LauncherError(
        ErrorCodes.DOWNLOAD_FAILED,
        `Failed to fetch version JSON for ${versionId}: ${(error as Error).message}`,
        { versionId, url: entry.url }
      )
    }
  }

  async downloadClientJar(versionId: string, versionJson: VersionJson): Promise<string> {
    const jarPath = this.dirManager.getVersionJarPath(versionId)

    const download = versionJson.downloads?.client
    if (!download) {
      throw new LauncherError(
        ErrorCodes.NOT_FOUND,
        `No client download found for version ${versionId}`,
        { versionId }
      )
    }

    // Verify existing
    if (await this.dirManager.pathExists(jarPath)) {
      const size = await this.dirManager.getFileSize(jarPath)
      if (size === download.size) {
        try {
          const sha1 = await this.fileVerifier.computeSha1(jarPath)
          if (sha1 === download.sha1) {
            this.logger.info('Manifest', `Client jar up to date: ${versionId}`)
            return jarPath
          }
        } catch {
          // Verification failed, re-download
        }
      }
    }

    this.logger.info('Manifest', `Downloading client jar: ${versionId}`)

    try {
      const response = await fetch(download.url)
      if (!response.ok) {
        throw new LauncherError(
          ErrorCodes.DOWNLOAD_FAILED,
          `Failed to download client jar: HTTP ${response.status}`,
          { url: download.url, versionId }
        )
      }

      const buffer = Buffer.from(await response.arrayBuffer())
      await fs.writeFile(jarPath, buffer)

      // Verify
      const sha1 = await this.fileVerifier.computeSha1(jarPath)
      if (sha1 !== download.sha1) {
        await fs.unlink(jarPath).catch(() => {})
        throw new LauncherError(
          ErrorCodes.FILE_CORRUPT,
          `Client jar SHA1 mismatch for ${versionId}`,
          { versionId, expected: download.sha1, actual: sha1 }
        )
      }

      this.logger.info('Manifest', `Client jar downloaded: ${versionId} (${buffer.length} bytes)`)
      return jarPath
    } catch (error) {
      if (error instanceof LauncherError) throw error
      throw new LauncherError(
        ErrorCodes.DOWNLOAD_FAILED,
        `Failed to download client jar: ${(error as Error).message}`,
        { versionId, url: download.url }
      )
    }
  }

  getManifest(): VersionManifest | null {
    return this.manifest ? JSON.parse(JSON.stringify(this.manifest)) : null
  }

  getVersions(type?: 'release' | 'snapshot' | 'old'): VersionManifestEntry[] {
    if (!this.manifest) return []

    let versions = [...this.manifest.versions]

    if (type === 'release') {
      versions = versions.filter(v => v.type === 'release')
    } else if (type === 'snapshot') {
      versions = versions.filter(v => v.type === 'snapshot')
    } else if (type === 'old') {
      versions = versions.filter(v => v.type === 'old_beta' || v.type === 'old_alpha')
    }

    return versions
  }

  getLatestRelease(): string | null {
    return this.manifest?.latest?.release ?? null
  }

  getLatestSnapshot(): string | null {
    return this.manifest?.latest?.snapshot ?? null
  }

  searchVersions(query: string, limit: number = 30): VersionManifestEntry[] {
    if (!this.manifest) return []
    const lower = query.toLowerCase()

    return this.manifest.versions
      .filter(v => v.id.toLowerCase().includes(lower))
      .slice(0, limit)
  }

  getVersionSummary(): { total: number; releases: number; snapshots: number; old: number } {
    if (!this.manifest) return { total: 0, releases: 0, snapshots: 0, old: 0 }

    const versions = this.manifest.versions
    return {
      total: versions.length,
      releases: versions.filter(v => v.type === 'release').length,
      snapshots: versions.filter(v => v.type === 'snapshot').length,
      old: versions.filter(v => v.type === 'old_beta' || v.type === 'old_alpha').length
    }
  }

  clearCache(): void {
    this.manifest = null
    this.versionCache.clear()
  }

  private mergeInherited(child: VersionJson, parent: VersionJson): VersionJson {
    const merged: VersionJson = {
      ...parent,
      ...child,
      // Deep merge arrays and objects
      libraries: [...(parent.libraries || []), ...(child.libraries || [])],
      downloads: { ...parent.downloads, ...child.downloads },
      assetIndex: child.assetIndex || parent.assetIndex
    }

    // Merge arguments if present
    if (child.arguments || parent.arguments) {
      const game = [
        ...((parent.arguments?.game as any[]) || []),
        ...((child.arguments?.game as any[]) || [])
      ]
      const jvm = [
        ...((parent.arguments?.jvm as any[]) || []),
        ...((child.arguments?.jvm as any[]) || [])
      ]
      merged.arguments = { game, jvm }
    }

    return merged
  }
}
