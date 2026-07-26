import * as path from 'path'
import * as fs from 'fs/promises'
import * as os from 'os'
import { LauncherError, ErrorCodes } from '../errors/LauncherError'
import { paths, platform } from '../../platform'

export class DirectoryManager {
  private baseDir: string
  private gameDir: string
  private ready: boolean = false

  constructor(baseDir?: string, gameDir?: string) {
    this.baseDir = baseDir || paths.getLauncherDir('mlauncher')
    this.gameDir = gameDir || paths.getMinecraftDir()
  }

  async init(): Promise<void> {
    const dirs = this.getAllDirectories()
    for (const dir of dirs) {
      await this.ensureDir(dir)
    }
    this.ready = true
  }

  isReady(): boolean {
    return this.ready
  }

  getBaseDir(): string {
    return this.baseDir
  }

  getGameDir(): string {
    return this.gameDir
  }

  getDownloadsDir(): string {
    return path.join(this.baseDir, 'downloads')
  }

  getRuntimesDir(): string {
    return path.join(this.baseDir, 'runtimes')
  }

  getVersionsDir(): string {
    return path.join(this.gameDir, 'versions')
  }

  getAssetsDir(): string {
    return path.join(this.gameDir, 'assets')
  }

  getLibrariesDir(): string {
    return path.join(this.gameDir, 'libraries')
  }

  getLogsDir(): string {
    return path.join(this.baseDir, 'logs')
  }

  getCacheDir(): string {
    return path.join(this.baseDir, 'cache')
  }

  getBundledJavaDir(): string {
    return path.join(this.baseDir, 'runtimes', 'java')
  }

  getSettingsPath(): string {
    return path.join(this.baseDir, 'settings.json')
  }

  getProfilesPath(): string {
    return path.join(this.baseDir, 'launcher_profiles.json')
  }

  getInstallationsPath(): string {
    return path.join(this.baseDir, 'installations.json')
  }

  getLogFilePath(): string {
    return path.join(this.getLogsDir(), `launcher-${this.getDateString()}.log`)
  }

  getVersionDir(versionId: string): string {
    return path.join(this.getVersionsDir(), versionId)
  }

  getVersionJsonPath(versionId: string): string {
    return path.join(this.getVersionDir(versionId), `${versionId}.json`)
  }

  getVersionJarPath(versionId: string): string {
    return path.join(this.getVersionDir(versionId), `${versionId}.jar`)
  }

  getAssetIndexPath(assetVersion: string): string {
    return path.join(this.getAssetsDir(), 'indexes', `${assetVersion}.json`)
  }

  getAssetObjectPath(hash: string): string {
    const prefix = hash.substring(0, 2)
    return path.join(this.getAssetsDir(), 'objects', prefix, hash)
  }

  getNativeDir(versionId: string): string {
    return path.join(this.getVersionDir(versionId), `${versionId}-natives`)
  }

  getAllDirectories(): string[] {
    return [
      this.baseDir,
      this.gameDir,
      this.getDownloadsDir(),
      this.getRuntimesDir(),
      this.getVersionsDir(),
      this.getAssetsDir(),
      path.join(this.getAssetsDir(), 'indexes'),
      path.join(this.getAssetsDir(), 'objects'),
      this.getLibrariesDir(),
      this.getLogsDir(),
      this.getCacheDir(),
      this.getBundledJavaDir()
    ]
  }

  setBaseDir(dir: string): void {
    this.baseDir = dir
    this.ready = false
  }

  setGameDir(dir: string): void {
    this.gameDir = dir
    this.ready = false
  }

  async ensureDir(dirPath: string): Promise<void> {
    try {
      await fs.mkdir(dirPath, { recursive: true })
    } catch (error) {
      throw new LauncherError(
        ErrorCodes.FILE_WRITE_ERROR,
        `Failed to create directory: ${dirPath}`,
        { path: dirPath, error: String(error) }
      )
    }
  }

  async pathExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath)
      return true
    } catch {
      return false
    }
  }

  async isDirectory(filePath: string): Promise<boolean> {
    try {
      const stat = await fs.stat(filePath)
      return stat.isDirectory()
    } catch {
      return false
    }
  }

  async getFileSize(filePath: string): Promise<number> {
    try {
      const stat = await fs.stat(filePath)
      return stat.size
    } catch {
      return -1
    }
  }

  private getDefaultLauncherDir(): string {
    return paths.getLauncherDir('mlauncher')
  }

  private getDefaultGameDir(): string {
    return paths.getMinecraftDir()
  }

  private getDateString(): string {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, '0')
    const d = String(now.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
}
