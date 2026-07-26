import * as path from 'path'
import * as fs from 'fs/promises'
import { createReadStream } from 'fs'
import { execSync } from 'child_process'
import * as os from 'os'
import { EventEmitter } from 'events'
import { DirectoryManager } from '../directories/DirectoryManager'
import { Logger } from '../logging/Logger'

export class NativeExtractor extends EventEmitter {
  private dirManager: DirectoryManager
  private logger: Logger

  constructor(dirManager: DirectoryManager, logger: Logger) {
    super()
    this.dirManager = dirManager
    this.logger = logger
  }

  async extract(libraries: any[], versionId: string): Promise<string> {
    const nativesDir = path.join(
      this.dirManager.getVersionDir(versionId),
      `${versionId}-natives`
    )

    await this.cleanNativesDir(nativesDir)

    const nativeLibs = this.getNativeLibraries(libraries)

    if (nativeLibs.length === 0) {
      this.logger.info('Natives', `No native libraries to extract for ${versionId}`)
      return nativesDir
    }

    this.logger.info('Natives', `Extracting ${nativeLibs.length} native libraries for ${versionId}`)

    let extracted = 0
    for (const libInfo of nativeLibs) {
      try {
        const libPath = path.join(this.dirManager.getLibrariesDir(), libInfo.path)

        if (!await this.dirManager.pathExists(libPath)) {
          this.logger.warn('Natives', `Native library not found: ${libInfo.path}`)
          continue
        }

        if (libInfo.path.endsWith('.jar')) {
          await this.extractJarNativeLibs(libPath, nativesDir, libInfo.extract)
        } else {
          await this.copyNativeFile(libPath, nativesDir)
        }

        extracted++
      } catch (error) {
        this.logger.warn('Natives', `Failed to extract ${libInfo.path}: ${(error as Error).message}`)
      }
    }

    this.logger.info('Natives', `Extracted ${extracted}/${nativeLibs.length} native libraries`)
    this.emit('natives:extracted', { versionId, count: extracted, total: nativeLibs.length })

    return nativesDir
  }

  getNativeLibraries(libraries: any[]): Array<{ path: string; extract: { exclude: string[] } | null }> {
    const natives: Array<{ path: string; extract: { exclude: string[] } | null }> = []

    for (const lib of libraries) {
      if (!lib.natives && !lib.extract) continue

      if (lib.rules) {
        const allowed = this.evaluateNativesRules(lib.rules)
        if (!allowed) continue
      }

      if (lib.natives) {
        const classifier = this.getNativeClassifier(lib.natives)
        if (classifier && lib.downloads?.classifiers?.[classifier]) {
          natives.push({
            path: lib.downloads.classifiers[classifier].path,
            extract: lib.extract || null
          })
        }
        continue
      }

      if (lib.extract && lib.downloads?.artifact) {
        natives.push({
          path: lib.downloads.artifact.path,
          extract: lib.extract
        })
      }
    }

    return natives
  }

  async getExtractedNatives(versionId: string): Promise<string | null> {
    const nativesDir = path.join(
      this.dirManager.getVersionDir(versionId),
      `${versionId}-natives`
    )

    const exists = await this.dirManager.pathExists(nativesDir)
    if (!exists) return null

    try {
      const entries = await fs.readdir(nativesDir)
      if (entries.length === 0) return null
      return nativesDir
    } catch {
      return null
    }
  }

  private async extractJarNativeLibs(
    jarPath: string,
    destDir: string,
    extractRules: { exclude: string[] } | null
  ): Promise<void> {
    await this.dirManager.ensureDir(destDir)
    const platform = process.platform

    // Use system unzip/jar command
    try {
      const tempDir = path.join(os.tmpdir(), `mlauncher_natives_${Date.now()}`)
      await fs.mkdir(tempDir, { recursive: true })

      if (platform === 'win32') {
        // Use PowerShell on Windows
        execSync(
          `powershell -Command "Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::ExtractToDirectory('${jarPath.replace(/'/g, "''")}', '${tempDir.replace(/'/g, "''")}')"`,
          { timeout: 30000, stdio: 'pipe' }
        )
      } else {
        // Use unzip on Unix
        execSync(`unzip -o "${jarPath}" -d "${tempDir}"`, { timeout: 30000, stdio: 'pipe' })
      }

      // Move native files to destDir
      const entries = await fs.readdir(tempDir, { withFileTypes: true })
      const excludeSet = new Set(extractRules?.exclude || [])

      for (const entry of entries) {
        if (entry.isDirectory()) continue
        if (excludeSet.has(entry.name)) continue
        if (!this.isNativeFile(entry.name)) continue

        const srcPath = path.join(tempDir, entry.name)
        const destPath = path.join(destDir, entry.name)
        await fs.copyFile(srcPath, destPath)

        if (platform !== 'win32') {
          await fs.chmod(destPath, 0o755).catch(() => {})
        }
      }

      // Cleanup temp
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {})

    } catch (error) {
      // Fallback: try reading entries from the jar using directory listing
      this.logger.warn('Natives', `System unzip failed, trying fallback for ${jarPath}`)
      await this.fallbackExtract(jarPath, destDir, extractRules)
    }
  }

  private async fallbackExtract(
    jarPath: string,
    destDir: string,
    extractRules: { exclude: string[] } | null
  ): Promise<void> {
    // Read the jar as a zip and extract native files manually using buffer scanning
    const buffer = await fs.readFile(jarPath)
    const excludeSet = new Set(extractRules?.exclude || [])

    try {
      // Simple ZIP parsing for native file extraction only
      const entries = this.parseZipEntries(buffer)
      for (const entry of entries) {
        if (excludeSet.has(entry.name)) continue
        if (!this.isNativeFile(entry.name)) continue

        const destPath = path.join(destDir, path.basename(entry.name))
        await fs.writeFile(destPath, entry.data)

        if (process.platform !== 'win32') {
          await fs.chmod(destPath, 0o755).catch(() => {})
        }
      }
    } catch (error) {
      throw new Error(`Failed to extract natives from ${jarPath}: ${(error as Error).message}`)
    }
  }

  private parseZipEntries(buffer: Buffer): Array<{ name: string; data: Buffer }> {
    const entries: Array<{ name: string; data: Buffer }> = []

    // Find End of Central Directory Record
    let eocdIndex = buffer.length - 22
    while (eocdIndex >= 0) {
      if (buffer[eocdIndex] === 0x50 && buffer[eocdIndex + 1] === 0x4b &&
          buffer[eocdIndex + 2] === 0x05 && buffer[eocdIndex + 3] === 0x06) {
        break
      }
      eocdIndex--
    }

    if (eocdIndex < 0) return entries

    const cdOffset = buffer.readUInt32LE(eocdIndex + 16)
    const cdEntries = buffer.readUInt16LE(eocdIndex + 10)

    let cdPos = cdOffset
    for (let i = 0; i < cdEntries; i++) {
      if (cdPos + 46 > buffer.length) break
      if (buffer[cdPos] !== 0x50 || buffer[cdPos + 1] !== 0x4b ||
          buffer[cdPos + 2] !== 0x01 || buffer[cdPos + 3] !== 0x02) break

      const fileNameLen = buffer.readUInt16LE(cdPos + 28)
      const extraFieldLen = buffer.readUInt16LE(cdPos + 30)
      const commentLen = buffer.readUInt16LE(cdPos + 32)
      const localHeaderOffset = buffer.readUInt32LE(cdPos + 42)

      const fileName = buffer.toString('utf-8', cdPos + 46, cdPos + 46 + fileNameLen)

      // Only extract files in root or 1 level deep
      if (fileName.includes('/') && !fileName.startsWith('META-INF')) {
        const depth = fileName.split('/').length - 1
        if (depth > 1 && !fileName.startsWith('org/')) {
          cdPos += 46 + fileNameLen + extraFieldLen + commentLen
          continue
        }
      }

      // Read local file header to get data
      if (localHeaderOffset + 30 <= buffer.length) {
        const compressionMethod = buffer.readUInt16LE(localHeaderOffset + 8)
        const compressedSize = buffer.readUInt32LE(localHeaderOffset + 20)
        const uncompressedSize = buffer.readUInt32LE(localHeaderOffset + 24)
        const localFileNameLen = buffer.readUInt16LE(localHeaderOffset + 26)
        const localExtraLen = buffer.readUInt16LE(localHeaderOffset + 28)
        const dataStart = localHeaderOffset + 30 + localFileNameLen + localExtraLen

        if (dataStart + compressedSize <= buffer.length) {
          let data: Buffer

          if (compressionMethod === 0) {
            data = buffer.subarray(dataStart, dataStart + compressedSize)
          } else if (compressionMethod === 8) {
            const zlib = require('zlib')
            data = zlib.inflateRawSync(buffer.subarray(dataStart, dataStart + compressedSize))
          } else {
            cdPos += 46 + fileNameLen + extraFieldLen + commentLen
            continue
          }

          entries.push({ name: path.basename(fileName), data })
        }
      }

      cdPos += 46 + fileNameLen + extraFieldLen + commentLen
    }

    return entries
  }

  private async copyNativeFile(filePath: string, destDir: string): Promise<void> {
    await this.dirManager.ensureDir(destDir)

    const fileName = path.basename(filePath)
    const destPath = path.join(destDir, fileName)

    await fs.copyFile(filePath, destPath)

    if (process.platform !== 'win32') {
      await fs.chmod(destPath, 0o755).catch(() => {})
    }
  }

  private async cleanNativesDir(nativesDir: string): Promise<void> {
    try {
      await fs.rm(nativesDir, { recursive: true, force: true })
    } catch {
      // Doesn't exist
    }
    await this.dirManager.ensureDir(nativesDir)
  }

  private isNativeFile(fileName: string): boolean {
    const lower = fileName.toLowerCase()
    if (process.platform === 'win32') {
      return lower.endsWith('.dll')
    } else if (process.platform === 'darwin') {
      return lower.endsWith('.dylib') || lower.endsWith('.jnilib')
    } else {
      return lower.endsWith('.so')
    }
  }

  private evaluateNativesRules(rules: any[]): boolean {
    for (const rule of rules) {
      if (rule.os) {
        const platform = process.platform
        let osName: string | undefined
        if (platform === 'win32') osName = 'windows'
        else if (platform === 'darwin') osName = 'osx'
        else osName = 'linux'

        if (rule.os.name && rule.os.name !== osName) {
          if (rule.action === 'allow') return false
          continue
        }

        if (rule.os.arch) {
          const is64 = process.arch.includes('64')
          const required64 = rule.os.arch.includes('64')
          if (is64 !== required64) {
            if (rule.action === 'allow') return false
            continue
          }
        }
      }

      if (rule.action === 'allow') return true
      if (rule.action === 'disallow') return false
    }

    return true
  }

  private getNativeClassifier(natives: Record<string, string>): string | null {
    const platform = process.platform
    let key: string
    if (platform === 'win32') key = 'windows'
    else if (platform === 'darwin') key = 'osx'
    else key = 'linux'

    const classifier = natives[key]
    if (!classifier) return null
    return classifier.replace('${arch}', process.arch === 'x64' ? '64' : '32')
  }
}
