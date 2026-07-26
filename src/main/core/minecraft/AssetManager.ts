import * as path from 'path'
import * as fs from 'fs/promises'
import { EventEmitter } from 'events'
import type { AssetIndex, AssetObject, AssetIndexRef } from './types'
import { RESOURCES_URL } from './types'
import { DirectoryManager } from '../directories/DirectoryManager'
import { Logger } from '../logging/Logger'
import { FileVerifier } from '../files/FileVerifier'
import { DownloadManager } from '../downloads/DownloadManager'
import { LauncherError, ErrorCodes } from '../errors/LauncherError'

interface AssetDownloadResult {
  total: number
  downloaded: number
  skipped: number
  failed: number
  errors: string[]
}

export class AssetManager extends EventEmitter {
  private dirManager: DirectoryManager
  private logger: Logger
  private fileVerifier: FileVerifier
  private downloadManager: DownloadManager

  constructor(
    dirManager: DirectoryManager,
    logger: Logger,
    fileVerifier: FileVerifier,
    downloadManager: DownloadManager
  ) {
    super()
    this.dirManager = dirManager
    this.logger = logger
    this.fileVerifier = fileVerifier
    this.downloadManager = downloadManager
  }

  async downloadAssetIndex(assetRef: AssetIndexRef): Promise<AssetIndex> {
    const indexPath = this.dirManager.getAssetIndexPath(assetRef.id)

    // Check if already downloaded and valid
    if (await this.dirManager.pathExists(indexPath)) {
      try {
        const sha1 = await this.fileVerifier.computeSha1(indexPath)
        if (sha1 === assetRef.sha1) {
          this.logger.info('Assets', `Asset index up to date: ${assetRef.id}`)
          const data = await fs.readFile(indexPath, 'utf-8')
          return JSON.parse(data)
        }
      } catch {
        // Corrupted, re-download
      }
    }

    this.logger.info('Assets', `Downloading asset index: ${assetRef.id}`)

    try {
      const response = await fetch(assetRef.url)
      if (!response.ok) {
        throw new LauncherError(
          ErrorCodes.DOWNLOAD_FAILED,
          `Failed to download asset index: HTTP ${response.status}`,
          { url: assetRef.url, assetIndex: assetRef.id }
        )
      }

      const buffer = Buffer.from(await response.arrayBuffer())

      // Verify SHA1
      const sha1 = await this.fileVerifier.computeSha1FromBuffer(buffer)
      if (sha1 !== assetRef.sha1) {
        throw new LauncherError(
          ErrorCodes.FILE_CORRUPT,
          `Asset index SHA1 mismatch for ${assetRef.id}`,
          { expected: assetRef.sha1, actual: sha1 }
        )
      }

      await fs.mkdir(path.dirname(indexPath), { recursive: true })
      await fs.writeFile(indexPath, buffer)

      const assetIndex: AssetIndex = JSON.parse(buffer.toString('utf-8'))
      this.logger.info('Assets', `Asset index downloaded: ${assetRef.id} (${Object.keys(assetIndex.objects || {}).length} objects)`)

      return assetIndex
    } catch (error) {
      if (error instanceof LauncherError) throw error
      throw new LauncherError(
        ErrorCodes.DOWNLOAD_FAILED,
        `Failed to download asset index: ${(error as Error).message}`,
        { assetIndex: assetRef.id }
      )
    }
  }

  async downloadAssets(
    assetIndex: AssetIndex,
    concurrency: number = 6,
    onProgress?: (current: number, total: number) => void
  ): Promise<AssetDownloadResult> {
    const objects = assetIndex.objects || {}
    const entries = Object.entries(objects)

    const result: AssetDownloadResult = {
      total: entries.length,
      downloaded: 0,
      skipped: 0,
      failed: 0,
      errors: []
    }

    this.logger.info('Assets', `Starting asset download: ${entries.length} objects`)

    // Process in batches
    const batches: AssetObject[][] = []
    for (let i = 0; i < entries.length; i += concurrency) {
      batches.push(entries.slice(i, i + concurrency).map(([, obj]) => obj))
    }

    let processed = 0
    for (const batch of batches) {
      const batchResults = await Promise.allSettled(
        batch.map(obj => this.downloadSingleAsset(obj))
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
      onProgress?.(processed, entries.length)
    }

    this.logger.info('Assets',
      `Asset download complete: ${result.downloaded} downloaded, ${result.skipped} skipped, ${result.failed} failed`
    )

    this.emit('assets:completed', result)

    return result
  }

  async installAssets(
    assetRef: AssetIndexRef,
    concurrency: number = 6,
    onProgress?: (current: number, total: number) => void
  ): Promise<AssetDownloadResult> {
    try {
      const assetIndex = await this.downloadAssetIndex(assetRef)
      return await this.downloadAssets(assetIndex, concurrency, onProgress)
    } catch (error) {
      this.logger.error('Assets', `Asset installation failed: ${(error as Error).message}`)
      throw error
    }
  }

  async verifyAssets(assetIndex: AssetIndex): Promise<{ valid: number; invalid: number; missing: number }> {
    const objects = assetIndex.objects || {}
    let valid = 0
    let invalid = 0
    let missing = 0

    for (const [, obj] of Object.entries(objects)) {
      const assetPath = this.dirManager.getAssetObjectPath(obj.hash)
      const exists = await this.dirManager.pathExists(assetPath)

      if (!exists) {
        missing++
        continue
      }

      try {
        const sha1 = await this.fileVerifier.computeSha1(assetPath)
        if (sha1 === obj.hash) {
          valid++
        } else {
          invalid++
        }
      } catch {
        invalid++
      }
    }

    this.logger.info('Assets', `Verification: ${valid} valid, ${invalid} invalid, ${missing} missing`)
    return { valid, invalid, missing }
  }

  private async downloadSingleAsset(obj: AssetObject): Promise<'downloaded' | 'skipped'> {
    const assetPath = this.dirManager.getAssetObjectPath(obj.hash)
    const prefix = obj.hash.substring(0, 2)
    const url = `${RESOURCES_URL}/${prefix}/${obj.hash}`

    // Check if exists and valid
    if (await this.dirManager.pathExists(assetPath)) {
      const size = await this.dirManager.getFileSize(assetPath)
      if (size === obj.size) {
        return 'skipped'
      }
      // Try SHA1 check for accuracy
      try {
        const sha1 = await this.fileVerifier.computeSha1(assetPath)
        if (sha1 === obj.hash) {
          return 'skipped'
        }
      } catch {
        // Corrupted, re-download
      }
    }

    try {
      const response = await fetch(url)
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      const buffer = Buffer.from(await response.arrayBuffer())

      // Verify
      const sha1 = await this.fileVerifier.computeSha1FromBuffer(buffer)
      if (sha1 !== obj.hash) {
        throw new Error(`SHA1 mismatch: expected ${obj.hash}, got ${sha1}`)
      }

      await fs.mkdir(path.dirname(assetPath), { recursive: true })
      await fs.writeFile(assetPath, buffer)

      return 'downloaded'
    } catch (error) {
      throw new LauncherError(
        ErrorCodes.DOWNLOAD_FAILED,
        `Failed to download asset: ${(error as Error).message}`,
        { hash: obj.hash, url }
      )
    }
  }
}
