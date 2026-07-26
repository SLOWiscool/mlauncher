import * as path from 'path'
import * as fs from 'fs/promises'
import { EventEmitter } from 'events'
import type { JavaRuntime } from '../types'
import { JavaDetector } from './JavaDetector'
import { DirectoryManager } from '../directories/DirectoryManager'
import { Logger } from '../logging/Logger'
import { JavaError, ErrorCodes } from '../errors/LauncherError'

interface JavaRuntimeInfo {
  id: string
  name: string
  version: string
  architecture: string
  path: string
  downloaded: boolean
  size: number
  url: string
}

const SUPPORTED_RUNTIMES: JavaRuntimeInfo[] = [
  {
    id: 'jre-legacy',
    name: 'Java 8 (Legacy)',
    version: '1.8.0_402',
    architecture: 'x64',
    path: '',
    downloaded: false,
    size: 0,
    url: 'https://api.adoptium.net/v3/binary/version/jdk8u402-b06/windows/x64/jre/hotspot/normal/eclipse'
  },
  {
    id: 'jre-17',
    name: 'Java 17 (Recommended)',
    version: '17.0.10',
    architecture: 'x64',
    path: '',
    downloaded: false,
    size: 0,
    url: 'https://api.adoptium.net/v3/binary/version/jdk-17.0.10+7/windows/x64/jre/hotspot/normal/eclipse'
  },
  {
    id: 'jre-21',
    name: 'Java 21 (Latest)',
    version: '21.0.2',
    architecture: 'x64',
    path: '',
    downloaded: false,
    size: 0,
    url: 'https://api.adoptium.net/v3/binary/version/jdk-21.0.2+13/windows/x64/jre/hotspot/normal/eclipse'
  }
]

export class JavaRuntimeManager extends EventEmitter {
  private detector: JavaDetector
  private dirManager: DirectoryManager
  private logger: Logger
  private runtimes: JavaRuntimeInfo[] = []

  constructor(detector: JavaDetector, dirManager: DirectoryManager, logger: Logger) {
    super()
    this.detector = detector
    this.dirManager = dirManager
    this.logger = logger
    this.runtimes = JSON.parse(JSON.stringify(SUPPORTED_RUNTIMES))
  }

  async init(): Promise<void> {
    const javaDir = this.dirManager.getBundledJavaDir()
    await this.dirManager.ensureDir(javaDir)

    const manifestPath = path.join(javaDir, 'runtimes.json')
    try {
      const data = await fs.readFile(manifestPath, 'utf-8')
      const saved = JSON.parse(data)
      this.runtimes = saved.map((s: any) => {
        const rt = this.runtimes.find(r => r.id === s.id) || s
        return { ...rt, ...s }
      })
    } catch {
      await this.saveManifest()
    }

    await this.scanDownloadedRuntimes()

    this.logger.info('JavaRuntimeManager', 'Java runtime manager initialized')
  }

  async getBestRuntime(requiredMajor: number = 17): Promise<JavaRuntime | null> {
    const systemRuntimes = await this.detector.detect()

    // Check bundled runtimes first
    const bundledJava = await this.getBundledJava(requiredMajor)
    if (bundledJava) {
      return bundledJava
    }

    // Check system runtimes
    if (systemRuntimes.found) {
      const best = systemRuntimes.runtimes.find(r => r.version.major >= requiredMajor)
      if (best) return best
      return systemRuntimes.runtimes[0]
    }

    return null
  }

  validateJava(javaPath: string): Promise<JavaRuntime | null> {
    return this.detector.validateJava(javaPath)
  }

  async getBundledJava(requiredMajor: number = 17): Promise<JavaRuntime | null> {
    for (const rt of this.runtimes) {
      if (!rt.downloaded) continue

      const major = this.parseMajorFromVersion(rt.version)
      if (major >= requiredMajor) {
        const javaPath = rt.path

        const validated = await this.detector.validateJava(javaPath)
        if (validated) {
          validated.isBundled = true
          return validated
        }
      }
    }

    return null
  }

  getAvailableRuntimes(): JavaRuntimeInfo[] {
    return [...this.runtimes]
  }

  getDownloadedRuntimes(): JavaRuntimeInfo[] {
    return this.runtimes.filter(r => r.downloaded)
  }

  isRuntimeDownloaded(id: string): boolean {
    return this.runtimes.find(r => r.id === id)?.downloaded || false
  }

  async markRuntimeDownloaded(id: string, path: string): Promise<void> {
    const rt = this.runtimes.find(r => r.id === id)
    if (!rt) {
      throw new JavaError(
        ErrorCodes.JAVA_NOT_FOUND,
        `Runtime '${id}' not found in manifest`,
        { runtimeId: id }
      )
    }

    rt.downloaded = true
    rt.path = path
    await this.saveManifest()
    this.emit('runtime:downloaded', id)
  }

  async removeRuntime(id: string): Promise<void> {
    const rt = this.runtimes.find(r => r.id === id)
    if (!rt) return

    try {
      if (rt.path) {
        await fs.rm(rt.path, { recursive: true, force: true })
      }
    } catch (error) {
      this.logger.warn('JavaRuntimeManager', `Failed to remove runtime directory: ${rt.path}`, { error })
    }

    rt.downloaded = false
    rt.path = ''
    await this.saveManifest()
    this.emit('runtime:removed', id)
  }

  getRuntimeById(id: string): JavaRuntimeInfo | undefined {
    return this.runtimes.find(r => r.id === id)
  }

  async getJavaExecutablePath(versionId: string, javaPath?: string): Promise<string> {
    if (javaPath) {
      const exists = await this.dirManager.pathExists(javaPath)
      if (exists) return javaPath
    }

    const versionMajor = this.getVersionMajor(versionId)

    // Check bundled
    const bundled = await this.getBundledJava(versionMajor)
    if (bundled) return bundled.path

    // Check system
    const systemRuntimes = await this.detector.detect()
    if (systemRuntimes.defaultPath) {
      return systemRuntimes.defaultPath
    }

    throw new JavaError(
      ErrorCodes.JAVA_NOT_FOUND,
      `No suitable Java runtime found for Minecraft ${versionId}`,
      { versionId, requiredMajor: versionMajor }
    )
  }

  private async scanDownloadedRuntimes(): Promise<void> {
    const javaDir = this.dirManager.getBundledJavaDir()

    for (const rt of this.runtimes) {
      const runtimeDir = path.join(javaDir, rt.id)
      const javaExe = process.platform === 'win32'
        ? path.join(runtimeDir, 'bin', 'java.exe')
        : path.join(runtimeDir, 'bin', 'java')

      const exists = await this.dirManager.pathExists(javaExe)
      if (exists) {
        rt.downloaded = true
        rt.path = javaExe
      }
    }

    await this.saveManifest()
  }

  private async saveManifest(): Promise<void> {
    const manifestPath = path.join(this.dirManager.getBundledJavaDir(), 'runtimes.json')
    await fs.writeFile(manifestPath, JSON.stringify(this.runtimes, null, 2), 'utf-8')
  }

  private parseMajorFromVersion(version: string): number {
    const match = version.match(/^(\d+)/)
    if (match) return parseInt(match[1], 10)
    // Java 8 format: 1.8.x
    const matchLegacy = version.match(/^1\.(\d+)/)
    return matchLegacy ? parseInt(matchLegacy[1], 10) : 0
  }

  private getVersionMajor(versionId: string): number {
    const match = versionId.match(/^1\.(\d+)/)
    if (match) {
      const minor = parseInt(match[1], 10)
      if (minor <= 8) return 8
      if (minor <= 16) return 11
      if (minor <= 20) return 17
      return 21
    }
    const modernMatch = versionId.match(/^(\d+)/)
    if (modernMatch) {
      const major = parseInt(modernMatch[1], 10)
      if (major <= 16) return 8
      if (major <= 20) return 17
      if (major <= 21) return 17
      return 21
    }
    return 17
  }
}
