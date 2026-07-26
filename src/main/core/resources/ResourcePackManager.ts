import { EventEmitter } from 'events'
import * as fs from 'fs/promises'
import * as path from 'path'
import { Logger } from '../logging/Logger'

export interface ResourcePack {
  id: string
  name: string
  path: string
  size: number
  enabled: boolean
  description?: string
  packFormat?: number
  iconPath?: string
  lastUpdated?: number
  updateAvailable?: boolean
}

export class ResourcePackManager extends EventEmitter {
  private logger: Logger
  private packs: ResourcePack[] = []
  private packsDir: string = ''

  constructor(logger: Logger) {
    super()
    this.logger = logger
  }

  async initialize(gameDir: string): Promise<void> {
    this.packsDir = path.join(gameDir, 'resourcepacks')
    await fs.mkdir(this.packsDir, { recursive: true })
    await this.scanPacks()
    this.logger.info('ResourcePacks', `Loaded ${this.packs.length} packs`)
  }

  async scanPacks(): Promise<ResourcePack[]> {
    this.packs = []
    try {
      const entries = await fs.readdir(this.packsDir)

      for (const entry of entries) {
        if (!entry.endsWith('.zip') && !entry.endsWith('.disabled')) continue

        const fullPath = path.join(this.packsDir, entry)
        const stat = await fs.stat(fullPath)
        const metadata = await this.extractPackMetadata(fullPath)

        this.packs.push({
          id: `rp_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
          name: entry.replace(/\.(zip|disabled)$/, ''),
          path: fullPath,
          size: stat.size,
          enabled: !entry.endsWith('.disabled'),
          description: metadata.description,
          packFormat: metadata.format,
          lastUpdated: stat.mtimeMs ? Date.now() : undefined
        })
      }
    } catch (error) {
      this.logger.error('ResourcePacks', `Scan failed: ${(error as Error).message}`)
    }

    this.emit('packs:updated', [...this.packs])
    return [...this.packs]
  }

  async installPack(sourcePath: string): Promise<ResourcePack | null> {
    try {
      const filename = path.basename(sourcePath)
      const destPath = path.join(this.packsDir, filename)

      await fs.copyFile(sourcePath, destPath)
      await this.scanPacks()

      const pack = this.packs.find(p => p.path === destPath)
      if (pack) this.emit('pack:installed', pack)
      return pack || null
    } catch (error) {
      this.logger.error('ResourcePacks', `Install failed: ${(error as Error).message}`)
      return null
    }
  }

  async togglePack(packId: string, enabled: boolean): Promise<boolean> {
    const pack = this.packs.find(p => p.id === packId)
    if (!pack) return false

    try {
      const disabledPath = pack.path + '.disabled'
      const enabledPath = pack.path.replace('.disabled', '')

      if (!enabled) {
        await fs.rename(pack.path, disabledPath)
        pack.path = disabledPath
        pack.enabled = false
      } else {
        if (pack.path.endsWith('.disabled')) {
          await fs.rename(pack.path, enabledPath)
          pack.path = enabledPath
        }
        pack.enabled = true
      }

      this.emit('pack:toggled', pack)
      this.emit('packs:updated', [...this.packs])
      return true
    } catch (error) {
      this.logger.error('ResourcePacks', `Toggle failed: ${(error as Error).message}`)
      return false
    }
  }

  async checkForUpdates(): Promise<ResourcePack[]> {
    return this.packs.filter(p => p.updateAvailable)
  }

  getPacks(): ResourcePack[] {
    return [...this.packs]
  }

  private async extractPackMetadata(
    packPath: string
  ): Promise<{ description?: string; format?: number }> {
    try {
      const { execSync } = await import('child_process')

      if (process.platform === 'win32') {
        const psScript = `
          $zip = [System.IO.Compression.ZipFile]::OpenRead("${packPath.replace(/"/g, '\\"')}")
          $entry = $zip.Entries | Where-Object { $_.Name -eq "pack.mcmeta" }
          if ($entry) {
            $reader = New-Object System.IO.StreamReader($entry.Open())
            $content = $reader.ReadToEnd()
            $reader.Close()
            $content
          }
          $zip.Dispose()
        `
        const result = execSync(
          `powershell -Command "${psScript.replace(/"/g, '\\"')}"`,
          { encoding: 'utf-8', timeout: 5000 }
        )

        if (result) {
          const data = JSON.parse(result)
          return {
            description: data.pack?.description,
            format: data.pack?.pack_format
          }
        }
      }
    } catch {
      // Can't extract metadata
    }
    return {}
  }
}
