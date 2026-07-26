import { EventEmitter } from 'events'
import * as fs from 'fs/promises'
import * as path from 'path'
import * as os from 'os'
import { Logger } from '../logging/Logger'
import { DownloadManager } from '../downloads/DownloadManager'
import type { ModpackManifest, ModpackFile, ModpackInstallOptions } from './types'

export class ModpackManager extends EventEmitter {
  private logger: Logger
  private downloadManager: DownloadManager

  constructor(logger: Logger, downloadManager: DownloadManager) {
    super()
    this.logger = logger
    this.downloadManager = downloadManager
  }

  async importMrpack(mrpackPath: string, gameDir: string): Promise<boolean> {
    try {
      this.emit('install:status', 'Extracting modpack...')

      // Extract the mrpack (which is a ZIP file)
      const extractDir = path.join(os.tmpdir(), `mlauncher-mrpack-${Date.now()}`)
      await fs.mkdir(extractDir, { recursive: true })

      // Extract using PowerShell's Expand-Archive on Windows
      await this.extractZip(mrpackPath, extractDir)

      // Read modrinth.index.json
      const indexPath = path.join(extractDir, 'modrinth.index.json')
      const indexContent = await fs.readFile(indexPath, 'utf-8')
      const index: ModpackManifest = JSON.parse(indexContent)

      this.emit('install:status', `Installing ${index.name} v${index.versionId}...`)
      this.logger.info('Modpack', `Installing ${index.name} with ${index.files.length} files`)

      // Install Overrides
      const overrideDir = path.join(extractDir, 'overrides')
      try {
        await this.copyDirectory(overrideDir, gameDir)
      } catch {
        // No overrides
      }

      // Install mods
      const modsDir = path.join(gameDir, 'mods')
      await fs.mkdir(modsDir, { recursive: true })

      let completed = 0
      const total = index.files.length

      for (const file of index.files) {
        this.emit('install:progress', completed / total)
        this.emit('install:status', `Downloading ${path.basename(file.path)}...`)

        const destPath = path.join(gameDir, file.path)
        await fs.mkdir(path.dirname(destPath), { recursive: true })

        // Try each download URL
        let downloaded = false
        for (const url of file.downloads) {
          try {
            await this.downloadManager.enqueue({
              url,
              destination: destPath,
              label: path.basename(file.path)
            })
            downloaded = true
            break
          } catch {
            continue
          }
        }

        if (!downloaded) {
          this.logger.warn('Modpack', `Failed to download: ${file.path}`)
        }

        completed++
      }

      // Clean up temp dir
      await fs.rm(extractDir, { recursive: true, force: true })

      this.emit('install:complete', { name: index.name, version: index.versionId })
      this.logger.info('Modpack', `Successfully installed ${index.name}`)
      return true
    } catch (error) {
      this.logger.error('Modpack', `Import failed: ${(error as Error).message}`)
      this.emit('install:error', (error as Error).message)
      return false
    }
  }

  async exportModpack(
    gameDir: string,
    name: string,
    version: string,
    outputPath: string
  ): Promise<boolean> {
    try {
      this.emit('export:status', 'Reading mods...')

      const modsDir = path.join(gameDir, 'mods')
      const files: ModpackFile[] = []

      try {
        const modFiles = await fs.readdir(modsDir)

        for (const modFile of modFiles) {
          if (!modFile.endsWith('.jar')) continue
          const modPath = path.join(modsDir, modFile)
          const stat = await fs.stat(modPath)

          const sha1 = await this.computeHash(modPath, 'sha1')
          const sha512 = await this.computeHash(modPath, 'sha512')

          files.push({
            path: `mods/${modFile}`,
            hashes: { sha1, sha512 },
            downloads: [],
            fileSize: stat.size
          })
        }
      } catch {
        this.logger.warn('Modpack', 'No mods directory found')
      }

      // Create manifest
      const manifest: ModpackManifest = {
        formatVersion: 1,
        game: 'minecraft',
        versionId: version,
        name,
        files,
        dependencies: {}
      }

      // Write temporary directory
      const tempDir = path.join(os.tmpdir(), `mlauncher-mrpack-export-${Date.now()}`)
      await fs.mkdir(tempDir, { recursive: true })

      await fs.writeFile(
        path.join(tempDir, 'modrinth.index.json'),
        JSON.stringify(manifest, null, 2)
      )

      // Copy overrides
      const overrides = ['config', 'scripts', 'kubejs', 'defaultconfigs']
      for (const dir of overrides) {
        const srcPath = path.join(gameDir, dir)
        try {
          await this.copyDirectory(srcPath, path.join(tempDir, 'overrides', dir))
        } catch {
          // Directory doesn't exist
        }
      }

      // Create ZIP
      await this.createZip(tempDir, outputPath)

      // Cleanup
      await fs.rm(tempDir, { recursive: true, force: true })

      this.emit('export:complete', { path: outputPath })
      return true
    } catch (error) {
      this.logger.error('Modpack', `Export failed: ${(error as Error).message}`)
      this.emit('export:error', (error as Error).message)
      return false
    }
  }

  private async extractZip(zipPath: string, destDir: string): Promise<void> {
    const { execSync } = await import('child_process')

    if (process.platform === 'win32') {
      execSync(
        `Expand-Archive -Path "${zipPath}" -DestinationPath "${destDir}" -Force`,
        { shell: 'powershell' }
      )
    } else {
      execSync(`unzip -o "${zipPath}" -d "${destDir}"`, { stdio: 'pipe' })
    }
  }

  private async createZip(sourceDir: string, outputPath: string): Promise<void> {
    const { execSync } = await import('child_process')

    if (process.platform === 'win32') {
      execSync(
        `Compress-Archive -Path "${sourceDir}\\*" -DestinationPath "${outputPath}" -Force`,
        { shell: 'powershell' }
      )
    } else {
      execSync(`cd "${sourceDir}" && zip -r "${outputPath}" .`, { stdio: 'pipe' })
    }
  }

  private async copyDirectory(src: string, dest: string): Promise<void> {
    await fs.mkdir(dest, { recursive: true })
    const entries = await fs.readdir(src, { withFileTypes: true })

    for (const entry of entries) {
      const srcPath = path.join(src, entry.name)
      const destPath = path.join(dest, entry.name)

      if (entry.isDirectory()) {
        await this.copyDirectory(srcPath, destPath)
      } else {
        await fs.copyFile(srcPath, destPath)
      }
    }
  }

  private async computeHash(
    filePath: string,
    algorithm: string
  ): Promise<string> {
    const crypto = await import('crypto')
    const content = await fs.readFile(filePath)
    return crypto.createHash(algorithm).update(content).digest('hex')
  }
}
