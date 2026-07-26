import * as path from 'path'
import * as fs from 'fs/promises'
import { EventEmitter } from 'events'
import * as os from 'os'
import type { Library, LibraryDownloadInfo, DownloadArtifact, Rule } from './types'
import { LIBRARIES_URL, MOJANG_MAVEN_URL } from './types'
import { DirectoryManager } from '../directories/DirectoryManager'
import { Logger } from '../logging/Logger'
import { FileVerifier } from '../files/FileVerifier'
import { LauncherError, ErrorCodes } from '../errors/LauncherError'

interface LibraryBatchResult {
  total: number
  downloaded: number
  skipped: number
  failed: number
  errors: string[]
  nativeCount: number
}

export class LibraryManager extends EventEmitter {
  private dirManager: DirectoryManager
  private logger: Logger
  private fileVerifier: FileVerifier

  constructor(dirManager: DirectoryManager, logger: Logger, fileVerifier: FileVerifier) {
    super()
    this.dirManager = dirManager
    this.logger = logger
    this.fileVerifier = fileVerifier
  }

  resolveLibraries(libraries: Library[], versionId: string): LibraryDownloadInfo[] {
    const result: LibraryDownloadInfo[] = []

    for (const lib of libraries) {
      // Check rules
      if (lib.rules && !this.evaluateRules(lib.rules)) {
        continue
      }

      // Main artifact
      if (lib.downloads?.artifact) {
        result.push({
          name: lib.name,
          path: lib.downloads.artifact.path || this.mavenPathFromName(lib.name),
          url: lib.downloads.artifact.url,
          sha1: lib.downloads.artifact.sha1,
          size: lib.downloads.artifact.size,
          isNative: false
        })
      }

      // Natives (platform-specific)
      if (lib.natives) {
        const classifier = this.getNativeClassifier(lib.natives)
        if (classifier && lib.downloads?.classifiers?.[classifier]) {
          const artifact = lib.downloads.classifiers[classifier]
          result.push({
            name: `${lib.name}:${classifier}`,
            path: artifact.path || this.mavenNativePath(lib.name, classifier),
            url: artifact.url,
            sha1: artifact.sha1,
            size: artifact.size,
            isNative: true
          })
        }
      }
    }

    return result
  }

  async downloadLibraries(
    libraries: Library[],
    versionId: string,
    concurrency: number = 6,
    onProgress?: (current: number, total: number) => void
  ): Promise<LibraryBatchResult> {
    const infos = this.resolveLibraries(libraries, versionId)

    const result: LibraryBatchResult = {
      total: infos.length,
      downloaded: 0,
      skipped: 0,
      failed: 0,
      errors: [],
      nativeCount: infos.filter(i => i.isNative).length
    }

    this.logger.info('Libraries',
      `Starting library download: ${infos.length} total (${result.nativeCount} natives)`
    )

    // Download in batches
    const batches: LibraryDownloadInfo[][] = []
    for (let i = 0; i < infos.length; i += concurrency) {
      batches.push(infos.slice(i, i + concurrency))
    }

    let processed = 0
    for (const batch of batches) {
      const batchResults = await Promise.allSettled(
        batch.map(info => this.downloadSingleLibrary(info))
      )

      for (const r of batchResults) {
        if (r.status === 'fulfilled') {
          if (r.value === 'downloaded') result.downloaded++
          else result.skipped++
        } else {
          result.failed++
          result.errors.push(r.reason?.message || 'Unknown error')
        }
      }

      processed += batch.length
      onProgress?.(processed, infos.length)
    }

    this.logger.info('Libraries',
      `Library download complete: ${result.downloaded} downloaded, ${result.skipped} skipped, ${result.failed} failed`
    )

    this.emit('libraries:completed', result)
    return result
  }

  async verifyLibrary(info: LibraryDownloadInfo): Promise<boolean> {
    const libPath = path.join(this.dirManager.getLibrariesDir(), info.path)

    const exists = await this.dirManager.pathExists(libPath)
    if (!exists) return false

    if (info.sha1) {
      try {
        const sha1 = await this.fileVerifier.computeSha1(libPath)
        return sha1 === info.sha1
      } catch {
        return false
      }
    }

    if (info.size) {
      const size = await this.dirManager.getFileSize(libPath)
      return size === info.size
    }

    return true
  }

  verifyAllLibraries(infos: LibraryDownloadInfo[]): Promise<boolean[]> {
    return Promise.all(infos.map(info => this.verifyLibrary(info)))
  }

  private async downloadSingleLibrary(info: LibraryDownloadInfo): Promise<'downloaded' | 'skipped'> {
    const libPath = path.join(this.dirManager.getLibrariesDir(), info.path)

    // Check if exists and valid
    if (await this.verifyLibrary(info)) {
      return 'skipped'
    }

    // Try primary URL first, then fallback URLs
    const urls = [
      info.url,
      `${LIBRARIES_URL}/${info.path}`,
      `${MOJANG_MAVEN_URL}/${info.path}`
    ].filter(Boolean)

    let lastError: Error | null = null

    for (const url of urls) {
      try {
        const response = await fetch(url)
        if (!response.ok) continue

        const buffer = Buffer.from(await response.arrayBuffer())

        // Verify SHA1 if available
        if (info.sha1) {
          const sha1 = await this.fileVerifier.computeSha1FromBuffer(buffer)
          if (sha1 !== info.sha1) {
            lastError = new Error(`SHA1 mismatch: expected ${info.sha1}, got ${sha1}`)
            continue
          }
        }

        // Verify size if available
        if (info.size && buffer.length !== info.size) {
          lastError = new Error(`Size mismatch: expected ${info.size}, got ${buffer.length}`)
          continue
        }

        // Write to disk
        await fs.mkdir(path.dirname(libPath), { recursive: true })
        await fs.writeFile(libPath, buffer)

        return 'downloaded'
      } catch (error) {
        lastError = error as Error
      }
    }

    throw new LauncherError(
      ErrorCodes.DOWNLOAD_FAILED,
      `Failed to download library ${info.name}: ${lastError?.message || 'All URLs failed'}`,
      { library: info.name, path: info.path }
    )
  }

  private evaluateRules(rules: Rule[]): boolean {
    if (!rules || rules.length === 0) return true

    let allowed = false

    for (const rule of rules) {
      if (this.evaluateRule(rule)) {
        allowed = rule.action === 'allow'
      }
    }

    return allowed
  }

  private evaluateRule(rule: Rule): boolean {
    // OS rule
    if (rule.os) {
      if (!this.matchOs(rule.os)) return false
    }

    // Features rule
    if (rule.features) {
      for (const [feature, enabled] of Object.entries(rule.features)) {
        if (!this.matchFeature(feature, enabled)) return false
      }
    }

    return true
  }

  private matchOs(osRule: NonNullable<Rule['os']>): boolean {
    const platform = process.platform
    let osName: string | undefined

    if (platform === 'win32') osName = 'windows'
    else if (platform === 'darwin') osName = 'osx'
    else osName = 'linux'

    if (osRule.name && osRule.name !== osName) return false

    if (osRule.arch) {
      const arch = process.arch
      const matches = osRule.arch === 'x86' ? arch.includes('32') : arch.includes('64')
      if (!matches) return false
    }

    if (osRule.version) {
      // Version matching is complex, skip for now
    }

    return true
  }

  private matchFeature(feature: string, enabled: boolean): boolean {
    // Features like 'is_demo_user', 'has_custom_resolution'
    // For now, return false for all features (standard launcher behavior)
    return false
  }

  private getNativeClassifier(natives: Record<string, string>): string | null {
    const platform = process.platform
    let key: string

    if (platform === 'win32') key = 'windows'
    else if (platform === 'darwin') key = 'osx'
    else key = 'linux'

    const classifier = natives[key]
    if (!classifier) return null

    // Replace ${arch} placeholder
    return classifier.replace('${arch}', process.arch === 'x64' ? '64' : '32')
  }

  private mavenPathFromName(name: string): string {
    const parts = name.split(':')
    if (parts.length < 3) return name

    const [group, artifact, version] = parts
    const groupPath = group.replace(/\./g, '/')
    return `${groupPath}/${artifact}/${version}/${artifact}-${version}.jar`
  }

  private mavenNativePath(name: string, classifier: string): string {
    const parts = name.split(':')
    const [group, artifact, version] = parts
    const groupPath = group.replace(/\./g, '/')
    return `${groupPath}/${artifact}/${version}/${artifact}-${version}-${classifier}.jar`
  }
}
