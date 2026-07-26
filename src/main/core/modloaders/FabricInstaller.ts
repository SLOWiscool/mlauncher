import { EventEmitter } from 'events'
import * as fs from 'fs/promises'
import * as path from 'path'
import { Logger } from '../logging/Logger'
import { DownloadManager } from '../downloads/DownloadManager'
import { FileVerifier } from '../files/FileVerifier'
import { FABRIC_META_URL } from './types'
import type { FabricMetaResponse, FabricLoaderEntry } from './types'

export class FabricInstaller extends EventEmitter {
  private logger: Logger
  private downloadManager: DownloadManager
  private fileVerifier: FileVerifier

  constructor(logger: Logger, downloadManager: DownloadManager, fileVerifier: FileVerifier) {
    super()
    this.logger = logger
    this.downloadManager = downloadManager
    this.fileVerifier = fileVerifier
  }

  async fetchLoaders(minecraftVersion: string): Promise<FabricLoaderEntry[]> {
    try {
      const response = await fetch(
        `${FABRIC_META_URL}/versions/loader/${minecraftVersion}`
      )
      if (!response.ok) return []
      const data: FabricLoaderEntry[] = await response.json()
      return data.sort((a, b) => b.build - a.build)
    } catch (error) {
      this.logger.error('Fabric', `Failed to fetch loaders: ${(error as Error).message}`)
      return []
    }
  }

  async getLatestLoader(minecraftVersion: string): Promise<string | null> {
    const loaders = await this.fetchLoaders(minecraftVersion)
    const stable = loaders.find(l => l.stable)
    return stable?.version || loaders[0]?.version || null
  }

  async install(
    minecraftVersion: string,
    loaderVersion: string,
    installDir: string,
    gameDir: string
  ): Promise<boolean> {
    try {
      this.emit('install:status', 'Fetching Fabric installer...')

      const installerMeta = await this.fetchInstaller()
      if (!installerMeta) {
        throw new Error('Failed to fetch Fabric installer metadata')
      }

      // Download Fabric installer
      const installerPath = path.join(installDir, `fabric-installer-${installerMeta.version}.jar`)
      this.emit('install:status', 'Downloading Fabric installer...')

      const installerUrl = installerMeta.url
      await this.downloadManager.download({
        url: installerUrl,
        destination: installerPath,
        label: 'Fabric Installer'
      })

      // Run installer (headless server mode)
      this.emit('install:status', 'Installing Fabric loader...')
      await this.runInstaller(installerPath, minecraftVersion, loaderVersion, gameDir)

      this.emit('install:complete', { loader: 'fabric', minecraftVersion, loaderVersion })
      this.logger.info('Fabric', `Installed loader ${loaderVersion} for MC ${minecraftVersion}`)
      return true
    } catch (error) {
      this.emit('install:error', (error as Error).message)
      this.logger.error('Fabric', `Install failed: ${(error as Error).message}`)
      return false
    }
  }

  private async fetchInstaller(): Promise<{ url: string; version: string } | null> {
    try {
      const response = await fetch(`${FABRIC_META_URL}/installer`)
      if (!response.ok) return null
      const data = await response.json()
      const entry = Array.isArray(data)
        ? data.find((installer: any) => installer.stable) || data[0]
        : data
      return entry?.url && entry?.version
        ? { url: entry.url, version: entry.version }
        : null
    } catch {
      return null
    }
  }

  private async runInstaller(
    installerPath: string,
    minecraftVersion: string,
    loaderVersion: string,
    gameDir: string
  ): Promise<void> {
    const javaHome = process.env.JAVA_HOME || ''
    const javaPath = javaHome ? path.join(javaHome, 'bin', 'java.exe') : 'java'

    const { execSync } = await import('child_process')

    const args = [
      `-jar "${installerPath}"`,
      'client',
      '-mcversion', minecraftVersion,
      '-loader', loaderVersion,
      '-dir', `"${gameDir}"`,
      '-noprofile'
    ]

    try {
      execSync(`"${javaPath}" ${args.join(' ')}`, {
        stdio: 'pipe',
        timeout: 120000
      })
    } catch (error) {
      throw new Error(`Fabric installer execution failed: ${(error as Error).message}`)
    }
  }
}
