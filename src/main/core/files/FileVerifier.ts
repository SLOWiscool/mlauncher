import * as crypto from 'crypto'
import * as fs from 'fs/promises'
import { createReadStream } from 'fs'
import * as path from 'path'
import type { FileVerificationResult } from '../types'
import { FileError, ErrorCodes } from '../errors/LauncherError'

export class FileVerifier {
  async verifyFile(filePath: string, expectedSha1: string): Promise<FileVerificationResult> {
    let actualHash: string | null = null
    let exists = false

    try {
      await fs.access(filePath)
      exists = true
      actualHash = await this.computeSha1(filePath)
    } catch (error: any) {
      if (error.code !== 'ENOENT') {
        throw new FileError(
          ErrorCodes.FILE_READ_ERROR,
          `Failed to read file for verification: ${error.message}`,
          filePath
        )
      }
    }

    const match = exists && actualHash !== null && actualHash.toLowerCase() === expectedSha1.toLowerCase()

    return {
      path: filePath,
      expectedHash: expectedSha1,
      actualHash,
      match,
      exists
    }
  }

  async verifyFiles(files: Array<{ path: string; sha1: string }>): Promise<FileVerificationResult[]> {
    const results: FileVerificationResult[] = []

    for (const file of files) {
      const result = await this.verifyFile(file.path, file.sha1)
      results.push(result)
    }

    return results
  }

  async verifyFilesConcurrent(files: Array<{ path: string; sha1: string }>, concurrency: number = 8): Promise<FileVerificationResult[]> {
    const results: FileVerificationResult[] = []
    const queue = [...files]

    const processBatch = async (): Promise<void> => {
      const batch = queue.splice(0, concurrency)
      if (batch.length === 0) return

      const batchResults = await Promise.all(
        batch.map(file => this.verifyFile(file.path, file.sha1))
      )
      results.push(...batchResults)

      if (queue.length > 0) {
        await processBatch()
      }
    }

    await processBatch()
    return results
  }

  async computeSha1(filePath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha1')
      const stream = createReadStream(filePath)

      stream.on('data', (data: Buffer) => hash.update(data))
      stream.on('end', () => resolve(hash.digest('hex')))
      stream.on('error', (error) => reject(
        new FileError(
          ErrorCodes.FILE_READ_ERROR,
          `Failed to compute SHA1: ${error.message}`,
          filePath
        )
      ))
    })
  }

  async computeSha256(filePath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha256')
      const stream = createReadStream(filePath)

      stream.on('data', (data: Buffer) => hash.update(data))
      stream.on('end', () => resolve(hash.digest('hex')))
      stream.on('error', (error) => reject(
        new FileError(
          ErrorCodes.FILE_READ_ERROR,
          `Failed to compute SHA256: ${error.message}`,
          filePath
        )
      ))
    })
  }

  async computeMd5(filePath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('md5')
      const stream = createReadStream(filePath)

      stream.on('data', (data: Buffer) => hash.update(data))
      stream.on('end', () => resolve(hash.digest('hex')))
      stream.on('error', (error) => reject(
        new FileError(
          ErrorCodes.FILE_READ_ERROR,
          `Failed to compute MD5: ${error.message}`,
          filePath
        )
      ))
    })
  }

  async computeSha1FromBuffer(buffer: Buffer): Promise<string> {
    return crypto.createHash('sha1').update(buffer).digest('hex')
  }

  async computeSha256FromBuffer(buffer: Buffer): Promise<string> {
    return crypto.createHash('sha256').update(buffer).digest('hex')
  }

  hashMatches(actual: string, expected: string): boolean {
    return actual.toLowerCase() === expected.toLowerCase()
  }

  verifyIntegrity(filePath: string, expectedSize: number, expectedSha1?: string): Promise<{
    valid: boolean
    sizeMatch: boolean
    hashMatch: boolean | null
    actualSize: number
    error?: string
  }> {
    return this._verifyIntegrity(filePath, expectedSize, expectedSha1)
  }

  private async _verifyIntegrity(
    filePath: string,
    expectedSize: number,
    expectedSha1?: string
  ): Promise<{
    valid: boolean
    sizeMatch: boolean
    hashMatch: boolean | null
    actualSize: number
    error?: string
  }> {
    try {
      const stat = await fs.stat(filePath)
      const sizeMatch = stat.size === expectedSize

      let hashMatch: boolean | null = null
      if (expectedSha1) {
        const actualHash = await this.computeSha1(filePath)
        hashMatch = this.hashMatches(actualHash, expectedSha1)
      }

      const valid = sizeMatch && (hashMatch !== false)

      return { valid, sizeMatch, hashMatch, actualSize: stat.size }
    } catch (error: any) {
      return {
        valid: false,
        sizeMatch: false,
        hashMatch: null,
        actualSize: -1,
        error: error.message
      }
    }
  }
}
