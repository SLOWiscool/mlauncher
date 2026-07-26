import { EventEmitter } from 'events'
import * as fs from 'fs/promises'
import * as path from 'path'
import * as os from 'os'
import { app } from 'electron'
import { Logger } from '../logging/Logger'
import { DownloadManager } from '../downloads/DownloadManager'

export interface UpdateInfo {
  version: string
  currentVersion: string
  releaseDate: string
  releaseNotes: string
  downloadUrl: string
  size: number
  sha256: string
  critical: boolean
}

export class UpdateManager extends EventEmitter {
  private logger: Logger
  private downloadManager: DownloadManager
  private updateUrl: string
  private currentVersion: string
  private updateInfo: UpdateInfo | null = null
  private updateDir: string = ''
  private checking = false

  constructor(
    logger: Logger,
    downloadManager: DownloadManager,
    updateUrl: string = 'https://api.example.com/mlauncher/updates'
  ) {
    super()
    this.logger = logger
    this.downloadManager = downloadManager
    this.updateUrl = updateUrl
    try {
      this.currentVersion = app.getVersion()
    } catch {
      this.currentVersion = '1.0.0'
    }
    this.updateDir = path.join(os.tmpdir(), 'mlauncher-updates')
  }

  async checkForUpdates(): Promise<UpdateInfo | null> {
    if (this.checking) return null
    this.checking = true

    try {
      this.emit('check:started')
      this.logger.info('Updater', `Checking for updates (v${this.currentVersion})...`)

      const response = await fetch(
        `${this.updateUrl}/check?v=${this.currentVersion}&platform=${process.platform}&arch=${process.arch}`,
        {
          headers: { 'User-Agent': `MLauncher/${this.currentVersion}` },
          signal: AbortSignal.timeout(10000)
        }
      )

      if (response.status === 204) {
        // No update available
        this.emit('check:uptodate')
        this.checking = false
        return null
      }

      if (!response.ok) {
        throw new Error(`Update check failed: HTTP ${response.status}`)
      }

      const data: UpdateInfo = await response.json()

      if (this.compareVersions(data.version, this.currentVersion) > 0) {
        this.updateInfo = data
        this.emit('check:available', data)
        this.logger.info('Updater', `Update available: v${data.version}`)
        this.checking = false
        return data
      }

      this.emit('check:uptodate')
      this.checking = false
      return null
    } catch (error) {
      this.logger.info('Updater', `Update check failed: ${(error as Error).message}`)
      this.emit('check:error', (error as Error).message)
      this.checking = false
      return null
    }
  }

  async downloadUpdate(): Promise<boolean> {
    if (!this.updateInfo) {
      await this.checkForUpdates()
      if (!this.updateInfo) return false
    }

    try {
      await fs.mkdir(this.updateDir, { recursive: true })

      const installerName = this.getInstallerName()
      const installerPath = path.join(this.updateDir, installerName)

      this.emit('download:started', this.updateInfo)
      this.logger.info('Updater', `Downloading v${this.updateInfo.version}...`)

      await this.downloadManager.enqueue({
        url: this.updateInfo.downloadUrl,
        destination: installerPath,
        label: `MLauncher v${this.updateInfo.version}`
      })
      await this.downloadManager.processQueue()

      // Verify SHA256
      const crypto = await import('crypto')
      const fileContent = await fs.readFile(installerPath)
      const hash = crypto.createHash('sha256').update(fileContent).digest('hex')

      if (hash.toLowerCase() !== this.updateInfo.sha256.toLowerCase()) {
        throw new Error('SHA256 mismatch - update file may be corrupted')
      }

      this.emit('download:completed', { path: installerPath, info: this.updateInfo })
      return true
    } catch (error) {
      this.logger.error('Updater', `Download failed: ${(error as Error).message}`)
      this.emit('download:error', (error as Error).message)
      return false
    }
  }

  async installUpdate(installerPath?: string): Promise<boolean> {
    const installer = installerPath || path.join(
      this.updateDir,
      this.getInstallerName()
    )

    try {
      await fs.access(installer)

      this.emit('install:starting')
      this.logger.info('Updater', 'Installing update...')

      if (process.platform === 'win32') {
        // Launch installer and quit
        const { spawn } = await import('child_process')
        const child = spawn(installer, ['/S', `/D=${path.dirname(app.getPath('exe'))}`], {
          detached: true,
          stdio: 'ignore'
        })
        child.unref()
      } else if (process.platform === 'darwin') {
        const { execSync } = await import('child_process')
        execSync(`open "${installer}"`, { stdio: 'ignore' })
      } else {
        // Linux - extract tar.gz and replace
        const { execSync } = await import('child_process')
        execSync(`tar -xzf "${installer}" -C "${path.dirname(app.getPath('exe'))}"`, {
          stdio: 'pipe'
        })
      }

      this.emit('install:completed')
      app.quit()
      return true
    } catch (error) {
      this.logger.error('Updater', `Install failed: ${(error as Error).message}`)
      this.emit('install:error', (error as Error).message)
      return false
    }
  }

  async rollback(): Promise<boolean> {
    try {
      // Check for backup directory
      const backupDir = path.join(this.updateDir, 'backup')
      await fs.access(backupDir)

      const appDir = path.dirname(app.getPath('exe'))

      // Restore from backup
      if (process.platform === 'win32') {
        const { execSync } = await import('child_process')
        execSync(
          `robocopy "${backupDir}" "${appDir}" /E /IS /IT`,
          { stdio: 'pipe' }
        )
      } else {
        const { execSync } = await import('child_process')
        execSync(`cp -r "${backupDir}/." "${appDir}/"`, { stdio: 'pipe' })
      }

      this.emit('rollback:completed')
      this.logger.info('Updater', 'Rollback completed')
      return true
    } catch (error) {
      this.logger.error('Updater', `Rollback failed: ${(error as Error).message}`)
      return false
    }
  }

  getUpdateInfo(): UpdateInfo | null {
    return this.updateInfo
  }

  getCurrentVersion(): string {
    return this.currentVersion
  }

  isChecking(): boolean {
    return this.checking
  }

  hasUpdate(): boolean {
    return this.updateInfo !== null
  }

  private getInstallerName(): string {
    const ext = process.platform === 'win32' ? '.exe'
      : process.platform === 'darwin' ? '.dmg'
      : '.tar.gz'

    return `MLauncher-${this.updateInfo?.version}-${process.platform}-${process.arch}${ext}`
  }

  private compareVersions(a: string, b: string): number {
    const partsA = a.split('.').map(Number)
    const partsB = b.split('.').map(Number)

    for (let i = 0; i < Math.max(partsA.length, partsB.length); i++) {
      const numA = partsA[i] || 0
      const numB = partsB[i] || 0
      if (numA > numB) return 1
      if (numA < numB) return -1
    }
    return 0
  }
}
