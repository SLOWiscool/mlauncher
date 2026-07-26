import { EventEmitter } from 'events'
import * as fs from 'fs/promises'
import * as path from 'path'
import { Logger } from '../logging/Logger'
import { DownloadManager } from '../downloads/DownloadManager'
import { FileVerifier } from '../files/FileVerifier'
import { FORGE_MAVEN_URL, FORGE_PROMOS_URL } from './types'
import type { ForgePromosResponse, ForgeVersionResponse } from './types'

export class ForgeInstaller extends EventEmitter {
  private logger: Logger
  private downloadManager: DownloadManager
  private fileVerifier: FileVerifier

  constructor(logger: Logger, downloadManager: DownloadManager, fileVerifier: FileVerifier) {
    super()
    this.logger = logger
    this.downloadManager = downloadManager
    this.fileVerifier = fileVerifier
  }

  async fetchVersions(minecraftVersion: string): Promise<string[]> {
    try {
      // Get promos for latest
      const promos = await this.fetchPromos()
      const versionList: string[] = []

      // Add latest recommended
      const recommended = promos[`${minecraftVersion}-recommended`]
      if (recommended) versionList.push(recommended)

      // Add latest
      const latest = promos[`${minecraftVersion}-latest`]
      if (latest && !versionList.includes(latest)) versionList.push(latest)

      // Try to fetch full version list
      try {
        const response = await fetch(
          `${FORGE_MAVEN_URL}/net/minecraftforge/forge/maven-metadata.json`
        )
        if (response.ok) {
          const data = await response.json()
          const mcVersions = data as Record<string, string[]>
          const versions = Object.keys(mcVersions)
            .filter(v => v.startsWith(`${minecraftVersion}-`))
            .map(v => v.substring(minecraftVersion.length + 1))
            .filter(v => !versionList.includes(v))

          versionList.push(...versions)
        }
      } catch {
        // Fallback to promos only
      }

      return versionList
    } catch (error) {
      this.logger.error('Forge', `Failed to fetch versions: ${(error as Error).message}`)
      return []
    }
  }

  async getLatestVersion(minecraftVersion: string): Promise<string | null> {
    const promos = await this.fetchPromos()
    const recommended = promos[`${minecraftVersion}-recommended`]
    if (recommended) return recommended
    return promos[`${minecraftVersion}-latest`] || null
  }

  async install(
    minecraftVersion: string,
    forgeVersion: string,
    installDir: string,
    gameDir: string
  ): Promise<boolean> {
    try {
      this.emit('install:status', 'Downloading Forge installer...')

      // Build Forge download URL
      const forgeFullVersion = `${minecraftVersion}-${forgeVersion}`
      const mavenPath = `net/minecraftforge/forge/${forgeFullVersion}/forge-${forgeFullVersion}-installer.jar`
      const installerUrl = `${FORGE_MAVEN_URL}/${mavenPath}`

      const installerPath = path.join(installDir, `forge-${forgeFullVersion}-installer.jar`)

      this.emit('install:progress', 0.1)
      await this.downloadManager.enqueue({
        url: installerUrl,
        destination: installerPath,
        label: `Forge ${forgeFullVersion}`
      })
      await this.downloadManager.processQueue()

      this.emit('install:progress', 0.4)
      this.emit('install:status', 'Running Forge installer...')

      // Run installer in headless mode
      await this.runInstaller(installerPath, gameDir)

      this.emit('install:progress', 1.0)
      this.emit('install:complete', { loader: 'forge', minecraftVersion, loaderVersion: forgeVersion })
      this.logger.info('Forge', `Installed ${forgeFullVersion}`)
      return true
    } catch (error) {
      this.emit('install:error', (error as Error).message)
      this.logger.error('Forge', `Install failed: ${(error as Error).message}`)
      return false
    }
  }

  private async fetchPromos(): Promise<Record<string, string>> {
    const response = await fetch(FORGE_PROMOS_URL)
    if (!response.ok) return {}
    const data: ForgePromosResponse = await response.json()
    return data.promos
  }

  private async runInstaller(installerPath: string, gameDir: string): Promise<void> {
    const javaHome = process.env.JAVA_HOME || ''
    const javaPath = javaHome ? path.join(javaHome, 'bin', 'java.exe') : 'java'

    const { execSync } = await import('child_process')

    const args = [
      `-jar "${installerPath}"`,
      '--installClient',
      `"${gameDir}"`
    ]

    try {
      execSync(`"${javaPath}" ${args.join(' ')}`, {
        stdio: 'pipe',
        timeout: 120000
      })
    } catch (error) {
      throw new Error(`Forge installer execution failed: ${(error as Error).message}`)
    }
  }
}
