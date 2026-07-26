import { EventEmitter } from 'events'
import * as path from 'path'
import { Logger } from '../logging/Logger'
import { DownloadManager } from '../downloads/DownloadManager'
import { NEOFORGE_MAVEN_URL, NEOFORGE_API_URL } from './types'

export class NeoForgeInstaller extends EventEmitter {
  private logger: Logger
  private downloadManager: DownloadManager

  constructor(logger: Logger, downloadManager: DownloadManager) {
    super()
    this.logger = logger
    this.downloadManager = downloadManager
  }

  async fetchVersions(minecraftVersion: string): Promise<string[]> {
    try {
      const response = await fetch(`${NEOFORGE_API_URL}/versions/${minecraftVersion}`)
      if (!response.ok) return []

      const data = await response.json()
      if (!data.versions) return []

      return data.versions.map((v: any) => v.version || v).filter(Boolean)
    } catch (error) {
      this.logger.error('NeoForge', `Failed to fetch versions: ${(error as Error).message}`)
      return []
    }
  }

  async getLatestVersion(minecraftVersion: string): Promise<string | null> {
    const versions = await this.fetchVersions(minecraftVersion)
    return versions[0] || null
  }

  async install(
    minecraftVersion: string,
    neoforgeVersion: string,
    installDir: string,
    gameDir: string
  ): Promise<boolean> {
    try {
      this.emit('install:status', 'Downloading NeoForge installer...')

      const fullVersion = `${minecraftVersion}-${neoforgeVersion}`
      const mavenPath = `net/neoforged/neoforge/${fullVersion}/neoforge-${fullVersion}-installer.jar`
      const installerUrl = `${NEOFORGE_MAVEN_URL}/${mavenPath}`

      const installerPath = path.join(installDir, `neoforge-${fullVersion}-installer.jar`)

      this.emit('install:progress', 0.1)
      await this.downloadManager.enqueue({
        url: installerUrl,
        destination: installerPath,
        label: `NeoForge ${fullVersion}`
      })
      await this.downloadManager.processQueue()

      this.emit('install:progress', 0.4)
      this.emit('install:status', 'Running NeoForge installer...')

      await this.runInstaller(installerPath, gameDir)

      this.emit('install:progress', 1.0)
      this.emit('install:complete', { loader: 'neoforge', minecraftVersion, loaderVersion: neoforgeVersion })
      this.logger.info('NeoForge', `Installed ${fullVersion}`)
      return true
    } catch (error) {
      this.emit('install:error', (error as Error).message)
      this.logger.error('NeoForge', `Install failed: ${(error as Error).message}`)
      return false
    }
  }

  private async runInstaller(installerPath: string, gameDir: string): Promise<void> {
    const javaHome = process.env.JAVA_HOME || ''
    const javaPath = javaHome ? path.join(javaHome, 'bin', 'java.exe') : 'java'

    const { execSync } = await import('child_process')

    const args = [
      `-jar "${installerPath}"`,
      '--install-client',
      `"${gameDir}"`
    ]

    try {
      execSync(`"${javaPath}" ${args.join(' ')}`, {
        stdio: 'pipe',
        timeout: 120000
      })
    } catch (error) {
      throw new Error(`NeoForge installer execution failed: ${(error as Error).message}`)
    }
  }
}
