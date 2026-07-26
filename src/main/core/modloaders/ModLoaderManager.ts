import { EventEmitter } from 'events'
import * as fs from 'fs/promises'
import * as path from 'path'
import { Logger } from '../logging/Logger'
import { DownloadManager } from '../downloads/DownloadManager'
import { FileVerifier } from '../files/FileVerifier'
import { DirectoryManager } from '../directories/DirectoryManager'
import { ForgeInstaller } from './ForgeInstaller'
import { FabricInstaller } from './FabricInstaller'
import { NeoForgeInstaller } from './NeoForgeInstaller'
import type { ModLoaderType, ModLoaderVersion, ModLoaderInstallResult } from './types'

export class ModLoaderManager extends EventEmitter {
  private forge: ForgeInstaller
  private fabric: FabricInstaller
  private neoforge: NeoForgeInstaller
  private logger: Logger
  private dirManager: DirectoryManager

  constructor(
    logger: Logger,
    downloadManager: DownloadManager,
    fileVerifier: FileVerifier,
    dirManager: DirectoryManager
  ) {
    super()
    this.logger = logger
    this.dirManager = dirManager
    this.forge = new ForgeInstaller(logger, downloadManager, fileVerifier)
    this.fabric = new FabricInstaller(logger, downloadManager, fileVerifier)
    this.neoforge = new NeoForgeInstaller(logger, downloadManager)

    this.setupForwarding()
  }

  async getAvailableVersions(
    loader: ModLoaderType,
    minecraftVersion: string
  ): Promise<string[]> {
    switch (loader) {
      case 'forge':
        return this.forge.fetchVersions(minecraftVersion)
      case 'fabric':
        const entries = await this.fabric.fetchLoaders(minecraftVersion)
        return entries.map(e => e.version)
      case 'neoforge':
        return this.neoforge.fetchVersions(minecraftVersion)
    }
  }

  async getLatestVersion(
    loader: ModLoaderType,
    minecraftVersion: string
  ): Promise<string | null> {
    switch (loader) {
      case 'forge':
        return this.forge.getLatestVersion(minecraftVersion)
      case 'fabric':
        return this.fabric.getLatestLoader(minecraftVersion)
      case 'neoforge':
        return this.neoforge.getLatestVersion(minecraftVersion)
    }
  }

  async install(
    loader: ModLoaderType,
    minecraftVersion: string,
    loaderVersion: string,
    gameDir: string
  ): Promise<ModLoaderInstallResult> {
    const installDir = path.join(this.dirManager.getCacheDir(), 'modloaders')
    await fs.mkdir(installDir, { recursive: true })

    this.emit('install:started', { loader, minecraftVersion, loaderVersion })

    let success = false
    switch (loader) {
      case 'forge':
        success = await this.forge.install(minecraftVersion, loaderVersion, installDir, gameDir)
        break
      case 'fabric':
        success = await this.fabric.install(minecraftVersion, loaderVersion, installDir, gameDir)
        break
      case 'neoforge':
        success = await this.neoforge.install(minecraftVersion, loaderVersion, installDir, gameDir)
        break
    }

    const result: ModLoaderInstallResult = {
      success,
      loader,
      version: loaderVersion,
      minecraftVersion,
      error: success ? undefined : 'Installation failed',
      installDir: success ? path.join(gameDir, 'versions') : undefined
    }

    if (success) {
      this.emit('install:completed', result)
    } else {
      this.emit('install:failed', result)
    }

    return result
  }

  async detectLoaders(gameDir: string): Promise<Array<{ loader: ModLoaderType; version: string; minecraftVersion: string }>> {
    const versionsDir = path.join(gameDir, 'versions')
    const detected: Array<{ loader: ModLoaderType; version: string; minecraftVersion: string }> = []

    try {
      const entries = await fs.readdir(versionsDir)

      for (const entry of entries) {
        const jsonPath = path.join(versionsDir, entry, `${entry}.json`)
        try {
          const data = JSON.parse(await fs.readFile(jsonPath, 'utf-8'))
          const id = data.id || ''

          if (id.includes('forge')) {
            const parts = id.split('-forge-')
            if (parts.length === 2) {
              detected.push({ loader: 'forge', version: parts[1], minecraftVersion: parts[0] })
            }
          } else if (id.includes('fabric-loader')) {
            const parts = id.split('-fabric-loader-')
            if (parts.length === 2) {
              detected.push({ loader: 'fabric', version: parts[1], minecraftVersion: parts[0] })
            }
          } else if (id.includes('neoforge')) {
            const parts = id.split('-neoforge-')
            if (parts.length === 2) {
              detected.push({ loader: 'neoforge', version: parts[1], minecraftVersion: parts[0] })
            }
          }
        } catch {
          continue
        }
      }
    } catch {
      // No versions directory
    }

    return detected
  }

  private setupForwarding(): void {
    const forwarders = [this.forge, this.fabric, this.neoforge]
    const events = ['install:status', 'install:progress', 'install:complete', 'install:error']

    for (const f of forwarders) {
      for (const ev of events) {
        f.on(ev, (data: any) => this.emit(ev, data))
      }
    }
  }
}
