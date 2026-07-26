import { EventEmitter } from 'events'
import * as path from 'path'
import * as fs from 'fs/promises'
import type { VersionJson, MinecraftInstallOptions, LibraryDownloadInfo, AssetIndex } from './types'
import { DEFAULT_INSTALL_OPTIONS } from './types'
import { ManifestManager } from './ManifestManager'
import { AssetManager } from './AssetManager'
import { LibraryManager } from './LibraryManager'
import { DirectoryManager } from '../directories/DirectoryManager'
import { Logger } from '../logging/Logger'
import { FileVerifier } from '../files/FileVerifier'
import { LauncherError, ErrorCodes } from '../errors/LauncherError'

export type InstallStep =
  | 'manifest'
  | 'version_json'
  | 'client_jar'
  | 'libraries'
  | 'asset_index'
  | 'assets'
  | 'logging'
  | 'verify'
  | 'complete'
  | 'error'

export interface InstallProgress {
  step: InstallStep
  progress: number
  total: number
  message: string
}

export interface InstallResult {
  versionId: string
  success: boolean
  steps: InstallStep[]
  librariesDownloaded: number
  assetsDownloaded: number
  errors: string[]
}

export class VersionInstaller extends EventEmitter {
  private manifestManager: ManifestManager
  private assetManager: AssetManager
  private libraryManager: LibraryManager
  private dirManager: DirectoryManager
  private logger: Logger
  private fileVerifier: FileVerifier
  private abortRequested: boolean = false

  constructor(
    manifestManager: ManifestManager,
    assetManager: AssetManager,
    libraryManager: LibraryManager,
    dirManager: DirectoryManager,
    logger: Logger,
    fileVerifier: FileVerifier
  ) {
    super()
    this.manifestManager = manifestManager
    this.assetManager = assetManager
    this.libraryManager = libraryManager
    this.dirManager = dirManager
    this.logger = logger
    this.fileVerifier = fileVerifier
  }

  async install(
    versionId: string,
    options: Partial<MinecraftInstallOptions> = {}
  ): Promise<InstallResult> {
    const opts: MinecraftInstallOptions = { ...DEFAULT_INSTALL_OPTIONS, ...options, versionId }
    this.abortRequested = false

    const steps: InstallStep[] = []
    const errors: string[] = []
    let librariesDownloaded = 0
    let assetsDownloaded = 0

    this.logger.info('Installer', `Starting installation of Minecraft ${versionId}`)

    try {
      // Step 1: Fetch manifest
      this.emitProgress('manifest', 0, 1, 'Fetching version manifest')
      await this.manifestManager.fetchManifest()
      steps.push('manifest')
      this.checkAborted()

      // Step 2: Fetch version JSON
      this.emitProgress('version_json', 0, 1, `Fetching version data for ${versionId}`)
      const versionJson = await this.manifestManager.fetchVersionJson(versionId)
      steps.push('version_json')
      this.checkAborted()

      // Step 3: Download client jar
      this.emitProgress('client_jar', 0, 1, 'Downloading Minecraft client')
      await this.manifestManager.downloadClientJar(versionId, versionJson)
      steps.push('client_jar')
      this.checkAborted()

      // Step 4: Download libraries
      if (opts.installLibraries && versionJson.libraries) {
        this.emitProgress('libraries', 0, versionJson.libraries.length, 'Downloading libraries')

        const libResult = await this.libraryManager.downloadLibraries(
          versionJson.libraries,
          versionId,
          opts.concurrency,
          (current, total) => {
            this.emitProgress('libraries', current, total, `Downloading libraries (${current}/${total})`)
          }
        )

        librariesDownloaded = libResult.downloaded
        errors.push(...libResult.errors.map(e => `Library: ${e}`))
        steps.push('libraries')
        this.checkAborted()
      }

      // Step 5: Download asset index
      if (opts.installAssets && versionJson.assetIndex) {
        this.emitProgress('asset_index', 0, 1, 'Downloading asset index')
        const assetIndex = await this.assetManager.downloadAssetIndex(versionJson.assetIndex)
        steps.push('asset_index')
        this.checkAborted()

        // Step 6: Download assets
        const totalAssets = Object.keys(assetIndex.objects || {}).length
        this.emitProgress('assets', 0, totalAssets, `Downloading assets (0/${totalAssets})`)

        const assetResult = await this.assetManager.downloadAssets(
          assetIndex,
          opts.concurrency,
          (current, total) => {
            this.emitProgress('assets', current, total, `Downloading assets (${current}/${total})`)
          }
        )

        assetsDownloaded = assetResult.downloaded
        errors.push(...assetResult.errors.map(e => `Asset: ${e}`))
        steps.push('assets')
        this.checkAborted()
      }

      // Step 7: Logging configs
      if (versionJson.logging) {
        this.emitProgress('logging', 0, Object.keys(versionJson.logging).length, 'Downloading logging configs')
        await this.downloadLoggingConfigs(versionJson)
        steps.push('logging')
      }

      // Step 8: Verify
      if (opts.verify) {
        this.emitProgress('verify', 0, 1, 'Verifying installation')
        await this.verifyInstallation(versionId, versionJson)
        steps.push('verify')
      }

      steps.push('complete')

      this.emitProgress('complete', 1, 1, `Minecraft ${versionId} installed successfully`)

      this.logger.info('Installer', `Installation complete: ${versionId}`)
      this.emit('install:complete', versionId)

      return {
        versionId,
        success: errors.length === 0,
        steps,
        librariesDownloaded,
        assetsDownloaded,
        errors
      }
    } catch (error) {
      const message = error instanceof LauncherError
        ? error.message
        : `Installation failed: ${(error as Error).message}`

      this.logger.error('Installer', message)
      errors.push(message)

      steps.push('error')

      this.emitProgress('error', 0, 1, message)
      this.emit('install:error', versionId, error)

      return {
        versionId,
        success: false,
        steps,
        librariesDownloaded,
        assetsDownloaded,
        errors
      }
    }
  }

  async verifyInstallation(versionId: string, versionJson?: VersionJson): Promise<boolean> {
    try {
      if (!versionJson) {
        versionJson = await this.manifestManager.fetchVersionJson(versionId)
      }

      let allValid = true

      // Verify client jar
      const jarPath = this.dirManager.getVersionJarPath(versionId)
      if (await this.dirManager.pathExists(jarPath)) {
        const client = versionJson.downloads?.client
        if (client?.sha1) {
          const sha1 = await this.fileVerifier.computeSha1(jarPath)
          if (sha1 !== client.sha1) {
            this.logger.warn('Installer', `Client jar corrupted for ${versionId}, will re-download`)
            allValid = false
          }
        }
      } else {
        allValid = false
      }

      // Verify version JSON
      const jsonPath = this.dirManager.getVersionJsonPath(versionId)
      if (!await this.dirManager.pathExists(jsonPath)) {
        allValid = false
      }

      // Verify libraries
      if (versionJson.libraries) {
        const libInfos = this.libraryManager.resolveLibraries(versionJson.libraries, versionId)
        const results = await this.libraryManager.verifyAllLibraries(libInfos)
        const failed = results.filter(r => !r)
        if (failed.length > 0) {
          this.logger.warn('Installer',
            `Library verification: ${failed.length}/${results.length} missing or corrupted`
          )
          allValid = false
        }
      }

      this.logger.info('Installer', `Installation verification: ${allValid ? 'PASSED' : 'ISSUES FOUND'}`)

      return allValid
    } catch (error) {
      this.logger.error('Installer', `Verification failed: ${(error as Error).message}`)
      return false
    }
  }

  async repairInstallation(versionId: string, options: Partial<MinecraftInstallOptions> = {}): Promise<InstallResult> {
    this.logger.info('Installer', `Repairing installation: ${versionId}`)

    const opts: MinecraftInstallOptions = { ...DEFAULT_INSTALL_OPTIONS, ...options, versionId }
    const errors: string[] = []
    let librariesDownloaded = 0
    let assetsDownloaded = 0

    try {
      const versionJson = await this.manifestManager.fetchVersionJson(versionId)

      // Re-download client jar if corrupted
      const jarPath = this.dirManager.getVersionJarPath(versionId)
      const client = versionJson.downloads?.client
      let jarValid = false

      if (client && await this.dirManager.pathExists(jarPath)) {
        const sha1 = await this.fileVerifier.computeSha1(jarPath)
        jarValid = sha1 === client.sha1
      }

      if (!jarValid && client) {
        this.logger.info('Installer', 'Re-downloading client jar')
        await this.manifestManager.downloadClientJar(versionId, versionJson)
      }

      // Verify and repair libraries
      if (opts.installLibraries && versionJson.libraries) {
        const libInfos = this.libraryManager.resolveLibraries(versionJson.libraries, versionId)
        const validResults = await this.libraryManager.verifyAllLibraries(libInfos)

        const toReDownload = libInfos.filter((_, i) => !validResults[i])
        if (toReDownload.length > 0) {
          this.logger.info('Installer', `Re-downloading ${toReDownload.length} corrupted/missing libraries`)

          for (const info of toReDownload) {
            try {
              await this.libraryManager['downloadSingleLibrary'](info)
              librariesDownloaded++
            } catch (error) {
              errors.push(`Library repair failed: ${info.name}`)
            }
          }
        }
      }

      // Verify and repair assets
      if (opts.installAssets && versionJson.assetIndex) {
        const assetIndex = await this.assetManager.downloadAssetIndex(versionJson.assetIndex)
        const verification = await this.assetManager.verifyAssets(assetIndex)

        if (verification.invalid > 0 || verification.missing > 0) {
          this.logger.info('Installer',
            `Re-downloading ${verification.invalid + verification.missing} assets`
          )

          const repairResult = await this.assetManager.downloadAssets(assetIndex, opts.concurrency)
          assetsDownloaded = repairResult.downloaded
          errors.push(...repairResult.errors.map(e => `Asset repair: ${e}`))
        }
      }

      this.logger.info('Installer', 'Repair complete')

      return {
        versionId,
        success: errors.length === 0,
        steps: ['verify', 'complete'],
        librariesDownloaded,
        assetsDownloaded,
        errors
      }
    } catch (error) {
      const message = `Repair failed: ${(error as Error).message}`
      errors.push(message)
      return {
        versionId,
        success: false,
        steps: ['error'],
        librariesDownloaded,
        assetsDownloaded,
        errors
      }
    }
  }

  cancel(): void {
    this.abortRequested = true
  }

  private async downloadLoggingConfigs(versionJson: VersionJson): Promise<void> {
    if (!versionJson.logging) return

    for (const [key, config] of Object.entries(versionJson.logging)) {
      const dest = path.join(this.dirManager.getAssetsDir(), 'log_configs', config.file.id)

      if (await this.dirManager.pathExists(dest)) {
        try {
          const sha1 = await this.fileVerifier.computeSha1(dest)
          if (sha1 === config.file.sha1) continue
        } catch {
          // Re-download
        }
      }

      try {
        const response = await fetch(config.file.url)
        if (!response.ok) {
          this.logger.warn('Installer', `Failed to download logging config: ${key}`)
          continue
        }

        const buffer = Buffer.from(await response.arrayBuffer())

        await fs.mkdir(path.dirname(dest), { recursive: true })
        await fs.writeFile(dest, buffer)

        this.logger.info('Installer', `Downloaded logging config: ${key}`)
      } catch (error) {
        this.logger.warn('Installer', `Failed to download logging config ${key}: ${(error as Error).message}`)
      }
    }
  }

  private emitProgress(step: InstallStep, progress: number, total: number, message: string): void {
    this.emit('install:progress', { step, progress, total, message } as InstallProgress)
  }

  private checkAborted(): void {
    if (this.abortRequested) {
      throw new LauncherError(
        ErrorCodes.DOWNLOAD_CANCELLED,
        'Installation was cancelled by user'
      )
    }
  }
}
